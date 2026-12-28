// Going back to a round: the page's files as they were then, and nothing lost on the way.
import {
  DesignError,
  compareText,
  type ProjectFiles,
  type Round,
  type SwashJson,
} from '@swash/design';
import { namedFiles } from '../board/connected';
import {
  copyOf,
  hashOf,
  keepRound,
  noteRecords,
  pageFiles,
  photograph,
  readHistory,
  writeHistory,
  type Page,
} from './rounds';

export interface GoBack {
  page: string;
  round: number;
  /** What to do with files other pages use too. Left out, nothing is written while any would change. */
  shared?: 'restore' | 'keep' | undefined;
}

export interface Restored {
  page: string;
  round: number;
  /** The files put back. */
  restored: string[];
  /** Files that would change other pages too, with those pages' titles. */
  shared: { file: string; pages: string[] }[];
  /** True when nothing was written because `shared` needs an answer. */
  ask?: true;
  /** The design system's files that differ from then, which going back leaves as they are. */
  system: string[];
}

export async function goBack(
  root: string,
  files: ProjectFiles,
  settings: SwashJson,
  { page: id, round: n, shared: answer }: GoBack,
): Promise<Restored> {
  const page = settings.pages?.find((p) => p.id === id);
  if (!page) throw new DesignError(`design/swash.json lists no page "${id}".`);
  const round = (await readHistory(files, id))?.rounds.find((r) => r.n === n);
  if (!round) throw new DesignError(`There is no round ${n} of the page "${id}".`);
  if (!Object.keys(round.files).length)
    throw new DesignError(
      `Round ${n} of "${id}" holds pictures only: list the page's source files under its "sources" in design/swash.json to be able to go back.`,
    );
  const differing = await differences(files, round);
  // design/work/ holds pages; the rest of design/ is the system, which going back leaves alone.
  const isSystem = (file: string) => /^design\/(?!work\/)/i.test(file);
  const system = differing.filter(isSystem);
  const changing = differing.filter((file) => !isSystem(file));
  const { shared, others } = await sharedWith(files, settings, page, changing);
  const result = { page: id, round: n, shared, system };
  if (shared.length && answer === undefined) return { ...result, restored: [], ask: true };
  const restored = changing.filter(
    (file) => answer !== 'keep' || !shared.some((s) => s.file === file),
  );
  if (!restored.length) return { ...result, restored };

  // Every copy is read and every target checked before the first write, so a bad one stops the run whole.
  const data = await Promise.all(
    restored.map(async (file) => {
      const hash = round.files[file] ?? '';
      const bytes = await files.readBytes(copyOf(id, hash));
      if (hashOf(bytes) !== hash)
        throw new DesignError(
          `The kept copy of "${file}" is not what round ${n} recorded, so nothing was written.`,
        );
      await files.checkSource(file);
      return [file, bytes] as const;
    }),
  );
  await keepPage(root, files, page, restored);
  // A shared file also changes the listed pages that use it, so how they look now is kept in their own history.
  if (answer === 'restore') for (const other of others) await keepPage(root, files, other, []);
  const written: string[] = [];
  try {
    for (const [file, bytes] of data) {
      await files.writeSource(file, bytes);
      written.push(file);
    }
  } catch (error) {
    throw new DesignError(
      `Going back stopped part way: ${(error as Error).message} Put back so far: ${written.join(', ') || 'nothing'}. The page as it was is the last round in its history.`,
    );
  }
  // The page as it now stands is a round of its own, which says where it came from.
  await keepPage(root, files, page, [], n);
  return { ...result, restored };
}

/** The round's files that are not as they were then. */
async function differences(files: ProjectFiles, round: Round): Promise<string[]> {
  const differing: string[] = [];
  for (const [file, hash] of Object.entries(round.files)) {
    const place = await files.locate(file);
    if (!('kind' in place) || hashOf(await files.readBytes(file)) !== hash) differing.push(file);
  }
  return differing.sort(compareText);
}

/** Which of `changing` other pages use: the listed pages, and every other HTML file of the project. */
async function sharedWith(
  files: ProjectFiles,
  settings: SwashJson,
  page: Page,
  changing: readonly string[],
): Promise<{ shared: Restored['shared']; others: Page[] }> {
  const others: Page[] = (settings.pages ?? []).filter((p) => p.id !== page.id);
  // A source of a listed page is that page's, not a page of its own.
  const named = new Set((settings.pages ?? []).flatMap((p) => [p.file, ...(p.sources ?? [])]));
  for (const { file, unreadable } of await files.list())
    if (!unreadable && /\.html?$/i.test(file) && !file.startsWith('design/') && !named.has(file))
      others.push({ id: file, title: file, file });
  const used = await Promise.all(
    others.map(async (other) => {
      // What an HTML source names is used by the page too.
      const html = (other.sources ?? []).filter((source) => /\.html?$/i.test(source));
      const theirs = await namedFiles(files, html);
      return { other, files: [...(await pageFiles(files, other)), ...theirs.keys()] };
    }),
  );
  const using = (file: string) => used.filter((entry) => entry.files.includes(file));
  return {
    shared: changing.flatMap((file) => {
      const pages = using(file).map((entry) => entry.other.title);
      return pages.length ? [{ file, pages }] : [];
    }),
    // Only listed pages have a history to keep.
    others: used
      .filter((entry) => settings.pages?.includes(entry.other))
      .filter((entry) => changing.some((file) => entry.files.includes(file)))
      .map((entry) => entry.other),
  };
}

/**
 * Keeps the page as it is now, files and pictures, with `writing`: files about to be written over, which the page may
 * no longer name. Before a restore it is what makes sure nothing is lost; after one, `from` is the round brought back.
 */
async function keepPage(
  root: string,
  files: ProjectFiles,
  page: Page,
  writing: readonly string[],
  from?: number,
): Promise<void> {
  const records = await noteRecords(files, await files.list(['design']));
  const extra = [];
  for (const file of writing) if ('kind' in (await files.locate(file))) extra.push(file);
  const sources = [...new Set([...(page.sources ?? []), ...extra])];
  const { history, fresh } = await keepRound(
    files,
    { page: { ...page, sources }, records, drawn: 'restored', asked: from === undefined },
    from,
  );
  if (fresh) {
    if (from === undefined) fresh.kept = true;
    await photograph(root, files, [{ page, round: fresh }]);
  }
  await writeHistory(files, page.id, history);
}
