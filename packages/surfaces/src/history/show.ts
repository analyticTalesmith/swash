// What the review page shows of each listed page's rounds, keeping the round being shown on the way.
import { posix } from 'node:path';
import {
  BOARD_HEADER,
  DesignError,
  compareText,
  type ListedFile,
  type PageHistory,
  type Problem,
  type ProjectFiles,
  type Round,
} from '@swash/design';
import { escape } from '../board/escape';
import {
  hashOf,
  historyFile,
  keepRound,
  noteRecords,
  photograph,
  pictureOf,
  readHistory,
  writeHistory,
  type NoteRecord,
  type Page,
} from './rounds';

export interface RoundView {
  n: number;
  at: string;
  from?: number;
  /** Changes when the round's pictures do. */
  id: string;
  /** The page that holds each picture, from design/board/, by width. */
  pictures: Record<string, string>;
  /** What the person said on this round, and what was changed for it. */
  notes: { words: string; change: string }[];
}

export interface Showing {
  page: Page;
  drawn: string;
  asked: boolean;
}

/** Keeps the round of each page being shown, and gives each page's rounds, by id, with the pages that show them. */
export async function showRounds(
  root: string,
  files: ProjectFiles,
  listed: readonly ListedFile[],
  shown: readonly Showing[],
): Promise<{
  rounds: Map<string, RoundView[]>;
  output: Map<string, string>;
  problems: { page: Page; reason: string }[];
  /** History files that could not be read; their pages are shown without history. */
  unread: Problem[];
}> {
  const records = await noteRecords(files, listed);
  const kept: { page: Page; history: PageHistory; fresh?: Round }[] = [];
  const unread: Problem[] = [];
  for (const showing of shown) {
    try {
      await readHistory(files, showing.page.id);
    } catch (error) {
      if (!(error instanceof DesignError)) throw error;
      const file = historyFile(showing.page.id);
      unread.push({ file, field: '(file)', message: error.message });
      continue;
    }
    kept.push({ page: showing.page, ...(await keepRound(files, { ...showing, records })) });
  }
  const problems = await photograph(
    root,
    files,
    kept.flatMap(({ page, fresh }) => (fresh ? [{ page, round: fresh }] : [])),
  );
  const rounds = new Map<string, RoundView[]>();
  const output = new Map<string, string>();
  for (const { page, history } of kept) {
    await writeHistory(files, page.id, history);
    rounds.set(
      page.id,
      history.rounds.map((round) => roundView(page, history, round, records, output)),
    );
  }
  return { rounds, output, problems, unread };
}

/**
 * What was said on a round: of a note that was said more to, only what is new here, and what was changed for it only
 * where it was last spoken of.
 */
function notesOf(
  history: PageHistory,
  round: Round,
  records: readonly NoteRecord[],
): RoundView['notes'] {
  const at = history.rounds.indexOf(round);
  const before = [history.earlier, ...history.rounds.slice(0, at).map((r) => r.notes)].flat();
  const after = history.rounds.slice(at + 1).flatMap((r) => r.notes);
  return [...round.notes]
    .sort((a, b) => compareText(a.id, b.id))
    .map(({ id, words }) => {
      const earlier = before.findLast((said) => said.id === id)?.words;
      const more = earlier !== undefined && words.startsWith(earlier);
      const changed = after.some((said) => said.id === id)
        ? undefined
        : records.find((record) => record.id === id)?.change;
      return { words: more ? words.slice(earlier.length).trim() : words, change: changed ?? '' };
    });
}

function roundView(
  page: Page,
  history: PageHistory,
  round: Round,
  records: readonly NoteRecord[],
  output: Map<string, string>,
): RoundView {
  const pictures: Record<string, string> = {};
  for (const width of round.pictures) {
    const address = `history/${page.id}-${round.n}-${width}.html`;
    const picture = posix.relative('design/board/history', pictureOf(page.id, round.n, width));
    const alt = escape(`${page.title}, version ${round.n}, ${width} wide`);
    output.set(
      `design/board/${address}`,
      `${BOARD_HEADER}\n<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${alt}</title><style>body{margin:0;background:#fff}img{display:block;width:100%}</style></head><body><img src="${picture}?${round.state.slice(0, 8)}" alt="${alt}"></body></html>\n`,
    );
    pictures[width] = address;
  }
  return {
    n: round.n,
    at: round.at,
    ...(round.from === undefined ? {} : { from: round.from }),
    id: hashOf(round.state).slice(0, 8),
    pictures,
    notes: notesOf(history, round, records),
  };
}
