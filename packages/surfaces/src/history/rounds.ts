// The rounds of a listed page (design/history/<page>/): what the person was shown, kept before their notes change it.
// The board tool keeps them each time it runs, so nothing depends on Claude remembering to copy a file first.
import { createHash } from 'node:crypto';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { openBrowser } from '@swash/checks';
import {
  DesignError,
  FeedbackNote,
  PageHistory,
  compareText,
  parseFrontMatter,
  readSections,
  routeFile,
  sectionText,
  type ListedFile,
  type ProjectFiles,
  type Round,
  type SwashJson,
} from '@swash/design';
import { isHidden, namedFiles } from '../board/connected';

export type Page = NonNullable<SwashJson['pages']>[number];

/** The widths a round has pictures at, the review page's Laptop and Phone. */
export const PICTURE_WIDTHS = [1280, 390] as const;

const folderOf = (id: string): string => `design/history/${id}`;
export const historyFile = (id: string): string => `${folderOf(id)}/history.json`;
export const copyOf = (id: string, hash: string): string => `${folderOf(id)}/files/${hash}`;
export const pictureOf = (id: string, n: number, width: number): string =>
  `${folderOf(id)}/${n}-${width}.png`;

export const hashOf = (data: Buffer | string): string =>
  createHash('sha256').update(data).digest('hex');

/** The route a saved note names: the address's path, or the file from the project's root. */
export function route(page: Page): string {
  if (page.url === undefined) return `/${page.file ?? ''}`;
  const { pathname, search, hash } = new URL(page.url);
  return pathname + search + hash;
}

/**
 * The files a page is made from, by project path: a saved page and what it names, and the `sources` listed for it.
 * The pages Swash writes are not among them.
 */
export async function pageFiles(files: ProjectFiles, page: Page): Promise<string[]> {
  const found = new Set(
    page.file === undefined ? [] : (await namedFiles(files, [page.file])).keys(),
  );
  for (const source of page.sources ?? []) {
    const place = await files.locate(source);
    if ('kind' in place && place.kind === 'file' && ![source, place.real].some(isHidden))
      found.add(source);
  }
  return [...found].filter((file) => !file.startsWith('design/board/')).sort(compareText);
}

export async function readHistory(
  files: ProjectFiles,
  id: string,
): Promise<PageHistory | undefined> {
  if ('refused' in (await files.locate(historyFile(id)))) return undefined;
  const text = await files.read(historyFile(id));
  try {
    return PageHistory.parse(JSON.parse(text));
  } catch {
    throw new DesignError(
      `${historyFile(id)} cannot be read, so it was left as it is; repair it, or move it away to start this page's history again.`,
    );
  }
}

export async function writeHistory(
  files: ProjectFiles,
  id: string,
  history: PageHistory,
): Promise<void> {
  await files.writeDesign?.(historyFile(id), `${JSON.stringify(history, null, 2)}\n`);
}

/** A feedback record on a screen: its route, how far it got and the two things written in it. */
export interface NoteRecord {
  id: string;
  route: string;
  status: FeedbackNote['status'];
  words: string;
  change: string;
}

export async function noteRecords(
  files: ProjectFiles,
  listed: readonly ListedFile[],
): Promise<NoteRecord[]> {
  const records: NoteRecord[] = [];
  for (const { file, unreadable } of listed) {
    if (unreadable || !/^design\/feedback\/[^/]+\.md$/.test(file)) continue;
    const parsed = parseFrontMatter(await files.read(file), '');
    if (!('data' in parsed)) continue;
    const note = FeedbackNote.safeParse(parsed.data);
    if (!note.success || !('route' in note.data.target)) continue;
    const sections = readSections(parsed.body);
    records.push({
      id: note.data.id,
      route: note.data.target.route,
      status: note.data.status,
      words: sectionText(sections, 'Note'),
      change: sectionText(sections, 'Change'),
    });
  }
  return records;
}

export interface Shown {
  page: Page;
  records: readonly NoteRecord[];
  /** What tells two showings apart when none of the page's files are known: the drawn page's version. */
  drawn: string;
  /** The person has said something about it that no record holds. */
  asked?: boolean;
}

/**
 * Keeps what is being shown of a page. A new round starts only when the page changed after the person said something
 * about the last one; a change before that takes the last one's place. Returns the history, not yet written, and the
 * round that needs its pictures, if the page is new to it.
 */
export async function keepRound(
  files: ProjectFiles,
  { page, records, drawn, asked }: Shown,
  from?: number,
): Promise<{ history: PageHistory; fresh?: Round }> {
  const before = await readHistory(files, page.id);
  const history = before ?? {
    // What was acted on before there was any history belongs to no round; its before-copy stays beside its record.
    earlier: records
      .filter((r) => r.route === route(page) && r.status !== 'open')
      .map(({ id, words }) => ({ id, words })),
    rounds: [],
  };
  const last = history.rounds.at(-1);
  if (last) await addNotes(files, page, history, last, records);
  if (last && asked) last.kept = true;

  const paths = await pageFiles(files, page);
  const copies: Record<string, string> = {};
  for (const file of paths) copies[file] = await keepCopy(files, page.id, file);
  const state = paths.length ? hashOf(JSON.stringify(copies)) : drawn;
  // A round whose pictures could not be taken gets them while the page is still as it was.
  const unpictured = last && last.pictures.length < PICTURE_WIDTHS.length;
  if (last && (last.state === state || onlyListedSince(last, copies, drawn))) {
    Object.assign(last, { state, files: copies });
    return { history, ...(unpictured ? { fresh: last } : {}) };
  }
  // The first round to hold any files is the only copy of them, whatever changes next.
  const firstFiles = paths.length > 0 && !!last && !Object.keys(last.files).length;
  const fresh: Round = {
    n: last ? last.n + (last.kept ? 1 : 0) : 1,
    at: new Date().toISOString(),
    state,
    files: copies,
    pictures: [],
    notes: [],
    // The first showing stays, whatever follows it.
    kept: !last || firstFiles,
    ...(from === undefined ? {} : { from }),
  };
  if (last && !last.kept) history.rounds.pop();
  history.rounds.push(fresh);
  if (!last) await addNotes(files, page, history, fresh, records);
  return { history, fresh };
}

/**
 * Whether `copies` differs from the round only by files listed since it was kept, such as an app page's `sources`:
 * then they are part of that round, not a change to the page.
 */
function onlyListedSince(
  round: Round,
  copies: Readonly<Record<string, string>>,
  drawn: string,
): boolean {
  const held = Object.entries(round.files);
  if (Object.keys(copies).length <= held.length) return false;
  // With no files to compare, the drawn page says whether it is still the same one.
  if (!held.length) return round.state === drawn;
  return held.every(([file, hash]) => copies[file] === hash);
}

/** A copy of one file under design/history/, named by what is in it, so a file that didn't change is kept once. */
async function keepCopy(files: ProjectFiles, id: string, file: string): Promise<string> {
  const data = await files.readBytes(file);
  const hash = hashOf(data);
  const copy = copyOf(id, hash);
  // A copy cut short, by a crash say, is written again rather than trusted.
  if ('refused' in (await files.locate(copy)) || hashOf(await files.readBytes(copy)) !== hash)
    await files.writeDesign?.(copy, data);
  return hash;
}

/**
 * Puts the records no round holds yet on `round`, the one the person was looking at, and gives each the before-copy
 * the check tool compares the page with, taken from that round.
 */
async function addNotes(
  files: ProjectFiles,
  page: Page,
  history: PageHistory,
  round: Round,
  records: readonly NoteRecord[],
): Promise<void> {
  const held = new Map(
    [...history.earlier, ...history.rounds.flatMap((r) => r.notes)].map((s) => [s.id, s.words]),
  );
  for (const { id, words, status, route: on } of records) {
    if (on !== route(page) || status === 'accepted' || held.get(id) === words) continue;
    round.notes = [...round.notes.filter((said) => said.id !== id), { id, words }];
    round.kept = true;
    const served = page.file ?? routeFile(on);
    const copy = served === undefined ? undefined : round.files[served];
    const beside = `design/feedback/${id}.before.html`;
    if (copy && 'refused' in (await files.locate(beside)))
      await files.writeDesign?.(beside, await files.readBytes(copyOf(page.id, copy)));
  }
}

/**
 * Takes each round's pictures, as the pages are now, in one browser. Returns why any could not be taken; the round
 * is kept without them.
 */
export async function photograph(
  root: string,
  files: ProjectFiles,
  jobs: readonly { page: Page; round: Round }[],
): Promise<{ page: Page; reason: string }[]> {
  if (!jobs.length) return [];
  const failed: { page: Page; reason: string }[] = [];
  const firstLine = (error: unknown) => (error as Error).message.split('\n')[0] ?? '';
  let browser: Awaited<ReturnType<typeof openBrowser>>;
  try {
    browser = await openBrowser(root);
  } catch (error) {
    return jobs.map(({ page }) => ({ page, reason: firstLine(error) }));
  }
  try {
    for (const { page, round } of jobs) {
      const address = page.url ?? pathToFileURL(path.join(root, page.file ?? '')).href;
      round.pictures = [];
      try {
        // Side by side: each is a tab of its own.
        const pictures = await Promise.all(
          PICTURE_WIDTHS.map(async (width) => {
            const tab = (await browser.newPage()) as unknown as Camera;
            await tab.setViewportSize({ width, height: 900 });
            await tab.goto(address);
            // A saved page is whole once loaded; an app fetches more afterwards.
            if (page.url !== undefined)
              await tab.waitForLoadState('networkidle', { timeout: 5000 }).catch(() => {});
            const picture = await tab.screenshot({ fullPage: true, animations: 'disabled' });
            await tab.close();
            return [width, picture] as const;
          }),
        );
        for (const [width, picture] of pictures) {
          await files.writeDesign?.(pictureOf(page.id, round.n, width), picture);
          round.pictures.push(width);
        }
      } catch (error) {
        failed.push({ page, reason: firstLine(error) });
      }
    }
  } finally {
    await browser.close();
  }
  return failed;
}

/** The part of a browser's page a picture needs. */
interface Camera {
  setViewportSize(size: { width: number; height: number }): Promise<void>;
  goto(address: string): Promise<unknown>;
  waitForLoadState(state: 'networkidle', options: { timeout: number }): Promise<void>;
  screenshot(options: { fullPage: boolean; animations: 'disabled' }): Promise<Buffer>;
  close(): Promise<void>;
}
