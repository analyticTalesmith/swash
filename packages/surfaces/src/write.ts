// From ../prism src/logic/project/projectListed.ts at e84c223: the part that makes the board and its pages. In
// Prism the token projection wrote them too; here the board tool writes them alone (ADR 0015), and each page
// carries the checks module's stamp of what it was made from, so the check can tell a stale page by hash.
import { posix } from 'node:path';
import {
  BOARD_FILE,
  BOARD_HEADER,
  DesignError,
  KIT_PAGE,
  KNOWN_DETECTORS,
  FILM_SCRIPT,
  PLAY_SCRIPT,
  SwashJson,
  REVIEW_FILE,
  type Problem,
  STRESS_FILE,
  THEME_FILE,
  TOKEN_FILE,
  TUNE_FILE,
  compareText,
  isGenerated,
  loadShippedRules,
  validateProject,
  type ListedFile,
  type ProjectFiles,
  type Rule,
} from '@swash/design';
import {
  pageStamp,
  stress,
  type PageInput,
  type StressCase,
  type StressParams,
} from '@swash/checks';
import type { Entry } from '@swash/knowledge';
import { seededRandom } from '@swash/system';
import { boardAsset } from './assets';
import { board, optionsBoard } from './board/board';
import { rebaseHtml } from './board/rebase';
import { beforeBody, review } from './board/review';
import { reviewPage } from './board/reviewPage';
import { goBack, type GoBack, type Restored } from './history/restore';
import { kitPage, liveRules, tuneData, tunePanel } from './tune/page';

export interface BoardResult {
  written: string[];
  removed: string[];
  unchanged: string[];
  /**
   * What is wrong with the brand notes (design/brand/guidelines.md) and which listed pages could not be read, by file
   * and field; the pages are made without them.
   */
  problems: Problem[];
  /** What going back did, or what it needs to know first. */
  restore?: Restored;
}

const STRESS_CASES: StressCase[] = ['long', 'empty', 'translated', 'rtl'];

/** A page this module writes: the board, the brand kit and tune pages, a stress page or a review copy. */
export const isPage = (file: string): boolean =>
  file === BOARD_FILE || TUNE_FILE.test(file) || STRESS_FILE.test(file) || REVIEW_FILE.test(file);

/**
 * The project's files, with every read kept: the pages' stamp lists what was read to make them. Generated files
 * (the pages themselves and the token projection) are left out, or writing a page would make it stale.
 */
function reading(files: ProjectFiles): { files: ProjectFiles; inputs: () => PageInput[] } {
  const read = new Map<string, string>();
  return {
    files: {
      ...files,
      read: async (file) => {
        const text = await files.read(file);
        read.set(file, text);
        return text;
      },
    },
    inputs: () =>
      [...read]
        .filter(([file, text]) => !file.startsWith('design/board/') && !isGenerated(file, text))
        .map(([file, text]) => ({ file, text })),
  };
}

/** Every page the design folder makes, by path, each starting with the board's header. */
async function pages(
  root: string,
  files: ProjectFiles,
  unrecorded: ProjectFiles,
  listed: readonly ListedFile[],
  effective: readonly Rule[],
  knowledge: readonly Entry[],
): Promise<{ output: Map<string, string>; problems: Problem[] }> {
  const output = new Map<string, string>();
  let problems: Problem[] = [];
  const tokenFiles = await Promise.all(
    listed
      .filter((item) => TOKEN_FILE.test(item.file) || THEME_FILE.test(item.file))
      .map(async ({ file }) => ({ file, data: JSON.parse(await files.read(file)) as unknown })),
  );
  const settings = listed.some((item) => item.file === 'design/swash.json')
    ? SwashJson.parse(JSON.parse(await files.read('design/swash.json')))
    : {};
  const saved = (settings.pages ?? []).flatMap((p) => (p.file ? [{ ...p, file: p.file }] : []));
  // The review panel a review copy carries. An artifact's copy gets the tune panel too, once there is a system.
  const reviewPanel = boardAsset('review-panel.html')
    .replace('/*__SWASH_SAVE__*/', () => boardAsset('review-save.js'))
    .replace(
      '/*__SWASH_PLAY__*/',
      () => `const swashPlay = ${PLAY_SCRIPT}, swashFilm = ${FILM_SCRIPT};`,
    );
  // Without tokens there is nothing to tune: the panel's Tune button would open nothing.
  const untuned = `${reviewPanel}<style>#swash-review #swash-review-tune{display:none}</style>`;
  let panel: string | undefined;
  let kit: string | undefined;
  if (tokenFiles.some(({ file }) => TOKEN_FILE.test(file))) {
    const floor = Number(
      effective.find((r) => r.record.id === 'text-contrast-minimum')?.record.params.normalRatio,
    );
    const edge = Number(
      effective.find((r) => r.record.id === 'non-text-contrast-minimum')?.record.params
        .minimumRatio,
    );
    const preview = await board(files, listed, { text: floor, edge }, knowledge);
    problems = preview.problems;
    output.set(BOARD_FILE, preview.board);
    const live = liveRules(effective);
    const tuneLinks = saved.map((p) => ({ title: p.title, href: `tune/${p.id}.html` }));
    const fixed = await tunePanel(
      tuneData(tokenFiles, settings, preview.mainTheme, floor, live, 'fixed', tuneLinks),
    );
    output.set(KIT_PAGE, kitPage(preview, fixed));
    kit = kitPage(preview, '');
    const links = (prefix: string, except?: string) => [
      { title: 'Brand kit', href: '../kit.html' },
      ...saved
        .filter((p) => p.id !== except)
        .map((p) => ({ title: p.title, href: `${prefix}${p.id}.html` })),
    ];
    const tuneIn = (start: 'open' | 'closed', to: ReturnType<typeof links>) =>
      tunePanel(tuneData(tokenFiles, settings, preview.mainTheme, floor, live, start, to));
    panel = reviewPanel + (await tuneIn('closed', links('../tune/')));
    for (const page of saved) {
      const target = `design/board/tune/${page.id}.html`;
      output.set(
        target,
        `${BOARD_HEADER}\n${beforeBody(
          rebaseHtml(await files.read(page.file), relativePrefix(target, page.file)),
          await tuneIn('open', links('', page.id)),
        )}`,
      );
    }
  } else {
    // Before any tokens exist, the layout and direction options can still be compared side by side.
    const options = await optionsBoard(files, listed, knowledge);
    if (options) {
      output.set(BOARD_FILE, options);
      panel = untuned;
    }
  }
  const whole = await reviewPage({
    root,
    files,
    unrecorded,
    listed,
    knowledge,
    settings,
    panel: untuned,
    ...(kit === undefined ? {} : { kit }),
  });
  for (const [file, text] of whole.output) output.set(file, text);
  // After the review page's copies: with a system, an artifact's own copy can be tuned too.
  if (panel !== undefined)
    for (const item of listed) {
      const match = /^design\/work\/([^/]+)\/index\.html$/.exec(item.file);
      if (match?.[1])
        output.set(
          `design/board/review/${match[1]}.html`,
          review(await files.read(item.file), match[1], panel),
        );
    }
  problems = [...problems, ...whole.problems];
  const fits = effective.find((r) => r.record.id === 'content-fits');
  if (fits) {
    for (const page of saved) {
      const html = await files.read(page.file);
      for (const kind of STRESS_CASES) {
        const target = `design/board/stress/${page.id}/${kind}.html`;
        // Seeded, so the same page makes the same stress page every time.
        const stressed = stress(html, kind, fits.record.params as StressParams, seededRandom(0));
        output.set(
          target,
          `${BOARD_HEADER}\n${rebaseHtml(stressed, relativePrefix(target, page.file))}`,
        );
      }
    }
  }
  return { output, problems };
}

/** What makes an address relative to `file` work from `target` instead. */
const relativePrefix = (target: string, file: string): string =>
  `${posix.relative(posix.dirname(target), posix.dirname(file)) || '.'}/`;

/** The page with the stamp on the line after its header, where the check looks for it. */
function stamped(page: string, stamp: string): string {
  const end = page.indexOf('\n');
  return `${page.slice(0, end)}\n${stamp}${page.slice(end)}`;
}

/**
 * Writes the board and its pages from a valid design folder. A page is written only when it changed; a generated
 * page no longer produced is removed; a hand-written file at a page's path stops the run before any write.
 */
export async function writeBoard(
  project: ProjectFiles,
  root: string,
  knowledge: () => Entry[],
  back?: GoBack,
): Promise<BoardResult> {
  let restore: Restored | undefined;
  if (back) {
    const settings = SwashJson.parse(JSON.parse(await project.read('design/swash.json')));
    restore = await goBack(root, project, settings, back);
    // Nothing was written, so there is nothing new to show until the person answers.
    if (restore.ask) return { written: [], removed: [], unchanged: [], problems: [], restore };
  }
  const { files, inputs } = reading(project);
  const validation = await validateProject(files, {
    shipped: await loadShippedRules(),
    detectors: KNOWN_DETECTORS,
    knowledge,
  });
  const location = await files.locate('design');
  const listed =
    'kind' in location && location.kind === 'folder' ? await files.list(['design']) : [];
  const { output: made, problems } = await pages(
    root,
    files,
    project,
    listed,
    validation.rules,
    knowledge(),
  );
  const stamp = pageStamp(inputs());
  const output = new Map([...made].map(([file, page]) => [file, stamped(page, stamp)]));
  const result: BoardResult = {
    written: [],
    removed: [],
    unchanged: [],
    problems,
    ...(restore ? { restore } : {}),
  };
  const removals: string[] = [];
  for (const file of output.keys()) await files.checkGenerated(file);
  for (const item of listed.filter(
    (item) => isPage(item.file) && !output.has(item.file) && !item.unreadable,
  )) {
    await files.checkGenerated(item.file);
    if (isGenerated(item.file, await project.read(item.file))) removals.push(item.file);
  }
  for (const [file, text] of output) {
    const place = await files.locate(file);
    if ('kind' in place) {
      const existing = await project.read(file);
      if (!isGenerated(file, existing))
        throw new DesignError(
          `${file} is not a generated file; move it, then run swash-local board`,
        );
      if (existing === text) {
        result.unchanged.push(file);
        continue;
      }
    }
    result.written.push(file);
  }
  for (const file of result.written) await files.write(file, output.get(file) ?? '');
  for (const file of removals) {
    await files.remove(file);
    result.removed.push(file);
  }
  result.written.sort(compareText);
  result.removed.sort(compareText);
  result.unchanged.sort(compareText);
  return result;
}
