// The one review page (design/board/review.html): everything there is to judge, one item at a time, each a review
// copy shown in a frame with the pinning panel, and one Save for all of them.
import { createHash } from 'node:crypto';
import { posix } from 'node:path';
import { drawPage, mockupIdea } from '@swash/checks';
import {
  BOARD_HEADER,
  BoardInbox,
  FeedbackInbox,
  FeedbackNote,
  KitInbox,
  PageControls,
  VideoPlan,
  planFile,
  sliderMarks,
  compareText,
  controlsFile,
  parseFrontMatter,
  type ListedFile,
  type Problem,
  type ProjectFiles,
  type SwashJson,
} from '@swash/design';
import type { Entry } from '@swash/knowledge';
import { readCatalog } from '@swash/system';
import { boardAsset } from '../assets';
import { route, type Page } from '../history/rounds';
import { showRounds, type RoundView, type Showing } from '../history/show';
import { elementText, readArtifacts } from './board';
import { rebaseHtml } from './rebase';
import { review, reviewCopy } from './review';

type Stage = 'brand-kit' | 'layout' | 'direction';
/** What a note on an item is on, as the saved file says it. */
type On = { page: string; route: string } | { artifact: string } | { brandKit: true };

export interface ReviewItem {
  key: string;
  group: string;
  name: string;
  on: On;
  /** The review copy, from design/board/. Absent when the page could not be read. */
  copy?: string;
  reason?: string;
  /** The copy is the page as a browser drew it, so what its scripts did no longer happens. */
  drawn?: true;
  /** Changes when what the copy shows changes. */
  version?: string;
  /** The running app a page was drawn from, which Live shows. */
  url?: string;
  /** The app does not allow itself to be shown inside another page. */
  refuses?: true;
  /** Notes saved and not yet acted on. */
  waiting: number;
  /** A component on its own page: it opens in Live, and its script is walled into its frame. */
  component?: true;
  /** A component not yet kept in the project. */
  mockup?: true;
  /** What a page is called first among the ways to do a part of it. A mockup is not "as it is now": nothing exists. */
  firstName?: string;
  /** The parts whose page as it is was chosen, on the page's own item: it is one item however many parts have ways. */
  chosenAsIs?: string[];
  /** The set of options the item belongs to: a stage, or `part:<page>:<element>` for the variations of a part. */
  set?: string;
  /** What choosing this item saves: the artifact's id. The page as it is saves as `original`, and is not an item of the set. */
  option?: string;
  chosen?: true;
  /** The part the set's pages differ in, and what a person calls it. */
  part?: { page: string; element: string };
  partName?: string;
  /** What had to change outside the part. */
  moves?: string;
  /** A listed page's rounds, oldest first; the last is the page as it is. */
  history?: RoundView[];
  /** The sliders a listed page declares. Apart from `version`: new sliders are not a new version of the page. */
  sliders?: PageControls;
  /** A mark for each slider that changes when it does, so what was kept of an earlier one is not taken for this one. */
  sliderMarks?: Record<string, string>;
  /** A video's plan, with the timing still waiting in the inbox laid over it. */
  plan?: VideoPlan;
  /** The size a video's frames are drawn at. */
  canvas?: { width: number; height: number };
}

const SET_TITLES: Record<Stage, string> = {
  'brand-kit': 'Choose colors and type',
  layout: 'Choose a layout',
  direction: 'Choose a look',
};

/**
 * The kit page's working notes, hidden in its review copy: pins do their work, and token names and unwritten
 * sections are not for judging. Of the tuning specimens, the controls a person can try stay.
 */
const KIT_COPY_STYLE =
  '<style>.kit-note,.kit-back,.kit-painted,.kit-missing,.guide-raw,.guide-tuning [data-component=alert],.guide-tuning [data-component=card],.guide-tuning [data-component=table],.guide-tuning .kit-stood{display:none!important}.guide-tuning{border:0!important;padding:0!important}.guide-tuning>summary{list-style:none}.guide-tuning>summary::-webkit-details-marker{display:none}</style>';

export interface ReviewSources {
  root: string;
  files: ProjectFiles;
  /** Reads that stay out of the pages' stamp: the inbox, whose files go once their notes are written as records. */
  unrecorded: ProjectFiles;
  listed: readonly ListedFile[];
  knowledge: readonly Entry[];
  settings: SwashJson;
  /** The review panel a copy carries. */
  panel: string;
  /** The brand kit page without its tune panel, when the project has a system to show. */
  kit?: string;
}

/** The review page and every copy it lists, by path, each starting with the header. */
export async function reviewPage(
  sources: ReviewSources,
): Promise<{ output: Map<string, string>; problems: Problem[] }> {
  const output = new Map<string, string>();
  const waiting = await waitingNotes(sources);
  const { pages, problems } = await finishedPages(sources, output, waiting);
  const components = await componentPages(sources, output, waiting);
  // Listed pages first: a variation that names a page and a component alike is the page's.
  const options = await openOptions(sources, output, waiting, [...pages, ...components], problems);
  problems.push(...(await addHistory(sources, pages, options, waiting.asked, output)));
  const kit =
    sources.kit === undefined ? [] : [await brandKit(sources, sources.kit, output, waiting)];
  const decks = await finishedDecks(sources, output, waiting, options);
  const videos = await plannedVideos(sources, output, waiting);
  const items = [...options, ...pages, ...components, ...decks, ...videos, ...kit];
  if (items.length) {
    output.set('design/board/review.html', `${BOARD_HEADER}\n${renderReviewPage(items)}`);
  }
  return { output, problems };
}

/** The review page holding `items`. Served (ADR 0025), it is told where the project's pages are: `pagesAt`. */
export function renderReviewPage(items: readonly object[], pagesAt?: string): string {
  const data = JSON.stringify({ items }).replaceAll('<', '\\u003c');
  const page = boardAsset('review-page.html')
    .replace('/*__SWASH_SAVE__*/', () => boardAsset('review-save.js'))
    .replace('/*__SWASH_VIDEO__*/', () => boardAsset('review-video.js'))
    .replace('/*__SWASH_SLIDERS__*/', () => boardAsset('review-sliders.js'))
    .replace('/*__SWASH_CONNECTED__*/', () =>
      pagesAt === undefined ? '' : boardAsset('review-connected.js'),
    )
    .replace('__SWASH_DATA__', () => data);
  return pagesAt === undefined
    ? page
    : page.replace('<head>', () => `<head><meta name="swash-pages" content="${pagesAt}">`);
}

interface Waiting {
  count: (on: On) => number;
  /** The option marked in a waiting file for a set, the latest file winning. */
  chosen: Map<string, string | null>;
  /** The listed pages a waiting file says something about. */
  asked: Set<string>;
  /** The latest waiting order and times of each video. */
  timing: Map<string, NonNullable<BoardInbox['timing']>[number]['frames']>;
}

/** A component's sample: its page on the review page, and the id a note or a variation of it names. */
const SAMPLE = /^design\/components\/([a-z0-9]+(?:-[a-z0-9]+)*)\.html$/;

const keyOf = (on: On): string => {
  if ('artifact' in on) return `option:${on.artifact}`;
  if (!('page' in on)) return 'brand-kit';
  return `${SAMPLE.test(on.route.slice(1)) ? 'component' : 'page'}:${on.page}`;
};

/** What is saved and not yet acted on: the notes in the inbox and the feedback records not yet accepted. */
async function waitingNotes({
  files,
  unrecorded,
  listed,
  settings,
}: ReviewSources): Promise<Waiting> {
  const counts = new Map<string, number>();
  const add = (on: On, n = 1) => counts.set(keyOf(on), (counts.get(keyOf(on)) ?? 0) + n);
  const chosen = new Map<string, string | null>();
  const asked = new Set<string>();
  const timing: Waiting['timing'] = new Map();
  const pageAt = new Map([
    ...listed.flatMap(({ file }) => {
      const id = SAMPLE.exec(file)?.[1];
      return id ? [[`/${file}`, id] as const] : [];
    }),
    ...(settings.pages ?? []).map((p) => [route(p), p.id] as const),
  ]);
  const inbox = listed
    .filter((item) => /^design\/feedback\/inbox\/[^/]+\.json$/.test(item.file) && !item.unreadable)
    .map((item) => item.file)
    .sort(compareText);
  for (const file of inbox) {
    const data = JSON.parse(await unrecorded.read(file)) as unknown;
    const board = BoardInbox.safeParse(data);
    if (board.success) {
      for (const { page, route: at, artifact } of board.data.notes)
        add(page ? { page, route: at ?? '' } : artifact ? { artifact } : { brandKit: true });
      for (const { page } of [
        ...board.data.notes,
        ...(board.data.asks ?? []),
        ...board.data.choices.flatMap((c) => (c.set === 'part' ? [c] : [])),
      ])
        if (page) asked.add(page);
      for (const { artifact, frames } of board.data.timing ?? []) {
        add({ artifact });
        timing.set(artifact, frames);
      }
      for (const choice of board.data.choices)
        chosen.set(
          choice.set === 'part' ? partSet(choice.page, choice.element) : choice.set,
          choice.option,
        );
      continue;
    }
    const one = FeedbackInbox.safeParse(data);
    if (one.success) add({ artifact: one.data.artifact }, one.data.notes.length);
    const kit = KitInbox.safeParse(data);
    if (kit.success) add({ brandKit: true }, kit.data.notes.length);
  }
  for (const item of listed.filter((x) => /^design\/feedback\/[^/]+\.md$/.test(x.file))) {
    const parsed = parseFrontMatter(await files.read(item.file), '');
    if (!('data' in parsed)) continue;
    const note = FeedbackNote.parse(parsed.data);
    if (note.status === 'accepted') continue;
    const { target } = note;
    if ('artifact' in target) add({ artifact: target.artifact });
    else if ('kit' in target) add({ brandKit: true });
    else {
      const page = pageAt.get(target.route);
      if (page) add({ page, route: target.route });
    }
  }
  return { count: (on) => counts.get(keyOf(on)) ?? 0, chosen, asked, timing };
}

/**
 * The options still waiting for a choice, set by set. An option is settled when it was chosen, or a decision note
 * names its files or lists it, by label or id, as considered. Any other option is a new round.
 */
async function openOptions(
  sources: ReviewSources,
  output: Map<string, string>,
  waiting: Waiting,
  pages: readonly ReviewItem[],
  problems: Problem[],
): Promise<ReviewItem[]> {
  const { files, listed, knowledge, panel } = sources;
  const artifacts = await readArtifacts(
    files,
    listed,
    knowledge.filter((entry) => entry.kind === 'medium'),
  );
  const notes = (await readCatalog(files, listed)).decisions.map((d) => d.note);
  const decided = notes.flatMap((note) => note.files);
  const considered = new Set(notes.flatMap((note) => note.considered.map((c) => c.option)));
  const settled = (a: (typeof artifacts)[number]) =>
    a.decision !== undefined ||
    considered.has(a.id) ||
    (a.label !== undefined && considered.has(a.label)) ||
    decided.some((file) => file.startsWith(`design/work/${a.id}/`));
  const items: ReviewItem[] = [];
  const open = artifacts.filter(
    (a) => !settled(a) && listed.some((item) => item.file === `design/work/${a.id}/index.html`),
  );
  const option = async (
    artifact: (typeof artifacts)[number],
    set: string,
    group: string,
    name?: string,
  ): Promise<ReviewItem> => {
    const page = `design/work/${artifact.id}/index.html`;
    const html = await files.read(page);
    const on = { artifact: artifact.id };
    output.set(`design/board/review/${artifact.id}.html`, review(html, artifact.id, panel));
    return {
      key: keyOf(on),
      group,
      name: name ?? artifact.label ?? titleOf(html) ?? artifact.id,
      on,
      copy: `review/${artifact.id}.html`,
      version: await version(files, page, html),
      waiting: waiting.count(on),
      set,
      option: artifact.id,
      ...(waiting.chosen.get(set) === artifact.id ? { chosen: true as const } : {}),
    };
  };
  for (const stage of ['brand-kit', 'layout', 'direction'] as const) {
    for (const artifact of open.filter((a) => a.stage === stage && !a.part))
      items.push(await option(artifact, stage, SET_TITLES[stage]));
  }

  // The variations of one part make a set. The page as it is belongs to each of its sets, and stays one item.
  const variations = open
    .flatMap((a) => (a.part ? [{ ...a, part: a.part }] : []))
    .sort((a, b) => compareText(a.part.label, b.part.label));
  for (const set of new Set(variations.map((a) => partSet(a.part.page, a.part.element)))) {
    const ways = variations.filter((a) => partSet(a.part.page, a.part.element) === set);
    const [first] = ways;
    const original = pages.find((item) => 'page' in item.on && item.on.page === first?.part.page);
    if (!first) continue;
    if (!original?.copy) {
      problems.push(
        ...ways.map((a) => ({
          file: `design/work/${a.id}/manifest.json`,
          field: 'part.page',
          message: 'names a page the review page cannot show, so this variation is not on it',
        })),
      );
      continue;
    }
    const { page, element, name } = first.part;
    const group = `Other ways: ${name}`;
    const part = { page, element };
    original.firstName ??= 'A · As it is now';
    if (waiting.chosen.get(set) === 'original') (original.chosenAsIs ??= []).push(set);
    for (const artifact of ways) {
      const { label, moves } = artifact.part;
      items.push({
        ...(await option(artifact, set, group, label)),
        ...(original.component ? { component: true as const } : {}),
        part,
        partName: name,
        ...(moves ? { moves } : {}),
      });
    }
  }
  return items;
}

const partSet = (page: string, element: string): string => `part:${page}:${element}`;

/** The finished decks in design/work/, to be played in Live and marked up in Still. */
async function finishedDecks(
  { files, listed, knowledge, panel }: ReviewSources,
  output: Map<string, string>,
  waiting: Waiting,
  options: readonly ReviewItem[],
): Promise<ReviewItem[]> {
  const mediums = knowledge.filter((entry) => entry.kind === 'medium');
  const items: ReviewItem[] = [];
  for (const artifact of await readArtifacts(files, listed, mediums)) {
    const page = `design/work/${artifact.id}/index.html`;
    const on = { artifact: artifact.id };
    if (artifact.medium !== 'deck' || artifact.stage !== 'build') continue;
    if (!listed.some((item) => item.file === page)) continue;
    if (options.some((item) => item.option === artifact.id)) continue;
    const html = await files.read(page);
    output.set(`design/board/review/${artifact.id}.html`, review(html, artifact.id, panel));
    items.push({
      key: keyOf(on),
      group: 'Decks',
      name: artifact.label ?? titleOf(html) ?? artifact.id,
      on,
      copy: `review/${artifact.id}.html`,
      version: await version(files, page, html),
      waiting: waiting.count(on),
    });
  }
  return items;
}

/**
 * Every video with a plan in design/work/: its outline, and its frames to play once they are drawn in index.html.
 * The options of a video's look are not here; they are compared like any others.
 */
async function plannedVideos(
  { files, listed, knowledge, panel }: ReviewSources,
  output: Map<string, string>,
  waiting: Waiting,
): Promise<ReviewItem[]> {
  const mediums = knowledge.filter((entry) => entry.kind === 'medium');
  const items: ReviewItem[] = [];
  for (const artifact of await readArtifacts(files, listed, mediums)) {
    const file = planFile(artifact.id);
    if (artifact.medium !== 'video' || artifact.stage !== 'build') continue;
    if (!listed.some((item) => item.file === file && !item.unreadable)) continue;
    const written = await files.read(file);
    // A plan with gaps is the check's to report; the page shows what reads.
    const read = VideoPlan.safeParse(JSON.parse(written));
    if (!read.success) continue;
    const canvas = mediums
      .find((entry) => entry.id === 'video')
      ?.canvases?.find((c) => c.name === artifact.canvas);
    const page = `design/work/${artifact.id}/index.html`;
    const html = listed.some((item) => item.file === page) ? await files.read(page) : undefined;
    if (html !== undefined)
      output.set(`design/board/review/${artifact.id}.html`, review(html, artifact.id, panel));
    const on = { artifact: artifact.id };
    items.push({
      key: keyOf(on),
      group: 'Videos',
      name: artifact.label ?? read.data.story.about,
      on,
      ...(html === undefined ? {} : { copy: `review/${artifact.id}.html` }),
      version:
        html === undefined ? hash(written) : hash(written + (await version(files, page, html))),
      waiting: waiting.count(on),
      plan: retimed(read.data, waiting.timing.get(artifact.id)),
      ...(canvas?.height === undefined
        ? {}
        : { canvas: { width: canvas.width, height: canvas.height } }),
    });
  }
  return items;
}

type Timed = NonNullable<BoardInbox['timing']>[number]['frames'];

/** The plan in the order and with the times given, when they are of the same frames. */
function retimed(plan: VideoPlan, timing: Timed | undefined): VideoPlan {
  const byId = new Map(plan.frames.map((frame) => [frame.id, frame]));
  if (!timing || timing.length !== byId.size || !timing.every(({ id }) => byId.has(id)))
    return plan;
  return {
    ...plan,
    frames: timing.map(({ id, rest, out }) => {
      const { out: _was, ...frame } = byId.get(id)!;
      return { ...frame, rest, ...(out ? { out } : {}) };
    }),
  };
}

/**
 * Whether an app's answer forbids showing it inside a page opened from disk, which no origin it could name matches.
 * A server that doesn't answer is left to the review page, which looks again when the person goes Live.
 */
async function refusesFraming(url: string): Promise<boolean> {
  const answer = await fetch(url, { signal: AbortSignal.timeout(10_000) }).catch(() => undefined);
  if (!answer) return false;
  return (
    /deny|sameorigin/i.test(answer.headers.get('x-frame-options') ?? '') ||
    /(?:^|;)\s*frame-ancestors\s/i.test(answer.headers.get('content-security-policy') ?? '')
  );
}

/**
 * Keeps each listed page's round and puts its rounds on its item. A page the person has said something about, or has
 * other ways open for, keeps this round when it next changes.
 */
async function addHistory(
  { root, unrecorded, listed, settings }: ReviewSources,
  pages: readonly ReviewItem[],
  options: readonly ReviewItem[],
  asked: ReadonlySet<string>,
  output: Map<string, string>,
): Promise<Problem[]> {
  const shown = new Map<ReviewItem, Showing>();
  for (const item of pages) {
    if (!('page' in item.on)) continue;
    const id = item.on.page;
    const page = (settings.pages ?? []).find((p: Page) => p.id === id);
    // An app that isn't running has no copy, but its listed sources can still be kept.
    if (!page || (!item.copy && !page.sources)) continue;
    shown.set(item, {
      page,
      drawn: item.version ?? '',
      asked: asked.has(id) || options.some((option) => option.part?.page === id),
    });
  }
  const kept = await showRounds(root, unrecorded, listed, [...shown.values()]);
  for (const [item, { page }] of shown) item.history = kept.rounds.get(page.id) ?? [];
  for (const [file, text] of kept.output) output.set(file, text);
  return [
    ...kept.unread,
    ...kept.problems.map(({ page, reason }) => ({
      file: 'design/swash.json',
      field: `pages.${(settings.pages ?? []).indexOf(page)}`,
      message: `no picture of this round could be taken: ${reason}`,
    })),
  ];
}

async function finishedPages(
  sources: ReviewSources,
  output: Map<string, string>,
  waiting: Waiting,
): Promise<{ pages: ReviewItem[]; problems: Problem[] }> {
  const { root, files, listed, settings, panel } = sources;
  const pages: ReviewItem[] = [];
  const problems: Problem[] = [];
  for (const [index, page] of (settings.pages ?? []).entries()) {
    const on = { page: page.id, route: route(page) };
    const declared = controlsFile(page.id);
    const sliders = listed.some(({ file, unreadable }) => file === declared && !unreadable)
      ? PageControls.parse(JSON.parse(await files.read(declared)))
      : undefined;
    const item = {
      key: keyOf(on),
      group: 'Pages',
      name: page.title,
      on,
      waiting: waiting.count(on),
      ...(page.url === undefined ? {} : { url: page.url }),
      ...(page.url !== undefined && (await refusesFraming(page.url))
        ? { refuses: true as const }
        : {}),
      ...(sliders ? { sliders, sliderMarks: sliderMarks(sliders) } : {}),
    };
    let html: string;
    let sheets = '';
    if (page.url === undefined) {
      const file = page.file ?? '';
      const copy = await savedCopy(files, file, await files.read(file));
      ({ html, sheets } = copy);
      pages.push({ ...item, copy: `review/page.${page.id}.html`, version: copy.version });
    } else {
      const drawn = await drawPage(root, page.url);
      if ('reason' in drawn) {
        pages.push({ ...item, reason: drawn.reason });
        problems.push({
          file: 'design/swash.json',
          field: `pages.${index}.url`,
          message: drawn.reason,
        });
        continue;
      }
      html = drawn.html;
      pages.push({
        ...item,
        copy: `review/page.${page.id}.html`,
        drawn: true,
        version: hash(html),
      });
    }
    output.set(
      `design/board/review/page.${page.id}.html`,
      reviewCopy(html, `page:${page.id}`, sheets + panel),
    );
  }
  return { pages, problems };
}

/** A saved file's review copy: its addresses made to work from design/board/review/, and what Live needs. */
async function savedCopy(
  files: ProjectFiles,
  file: string,
  source: string,
): Promise<{ html: string; sheets: string; version: string }> {
  const folder = `${posix.relative('design/board/review', posix.dirname(file))}/`;
  return {
    html: rebaseHtml(source, folder),
    sheets: await calmingSheets(files, file, source, folder),
    version: await version(files, file, source),
  };
}

/** A sample written as markup alone gets a page around it, on the system's CSS. */
const onItsOwnPage = (sample: string): string =>
  /<html[\s>]/i.test(sample)
    ? sample
    : `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" href="../css/index.css"></head><body>${sample}</body></html>`;

/** A component's id as a person would say it: `price-card` is "Price card". */
const spoken = (id: string): string =>
  (id[0] ?? '').toUpperCase() + id.slice(1).replaceAll('-', ' ');

/** Every component with a sample in design/components/, each on a page of its own. */
async function componentPages(
  { files, listed, panel }: ReviewSources,
  output: Map<string, string>,
  waiting: Waiting,
): Promise<ReviewItem[]> {
  const items: ReviewItem[] = [];
  for (const { file } of [...listed].sort((a, b) => compareText(a.file, b.file))) {
    const id = SAMPLE.exec(file)?.[1];
    if (!id) continue;
    const sample = onItsOwnPage(await files.read(file));
    const { html, sheets, version } = await savedCopy(files, file, sample);
    const on = { page: id, route: `/${file}` };
    const idea = mockupIdea(sample);
    output.set(
      `design/board/review/component.${id}.html`,
      reviewCopy(html, `component:${id}`, sheets + panel),
    );
    items.push({
      key: keyOf(on),
      group: 'Components',
      name: titleOf(sample) ?? spoken(id),
      on,
      copy: `review/component.${id}.html`,
      version,
      waiting: waiting.count(on),
      component: true,
      ...(idea === undefined
        ? {}
        : { mockup: true as const, firstName: `A · ${idea.trim() || 'First version'}` }),
    });
  }
  return items;
}

async function brandKit(
  { files, panel }: ReviewSources,
  kit: string,
  output: Map<string, string>,
  waiting: Waiting,
): Promise<ReviewItem> {
  const on = { brandKit: true as const };
  // The kit page sits in design/board/, one folder above its copy.
  const html = rebaseHtml(kit.replace(`${BOARD_HEADER}\n`, ''), '../');
  output.set(
    'design/board/review/brand.kit.html',
    reviewCopy(html, 'kit:brand', `${KIT_COPY_STYLE}${panel}`),
  );
  return {
    key: keyOf(on),
    group: 'Brand kit',
    name: 'Brand kit',
    on,
    copy: 'review/brand.kit.html',
    version: await version(files, 'design/board/kit.html', kit),
    waiting: waiting.count(on),
  };
}

const hash = (text: string): string => createHash('sha256').update(text).digest('hex').slice(0, 16);

const titleOf = (html: string): string | undefined =>
  elementText(html, (element) => element.tagName === 'title');

/** The local style sheets a page links, each with what it imports, under the address the page gives it. */
async function linkedSheets(
  files: ProjectFiles,
  file: string,
  html: string,
): Promise<{ href: string; css: string[] }[]> {
  const read = new Set<string>();
  const sheets: { href: string; css: string[] }[] = [];
  const follow = async (from: string, address: string, into: string[]): Promise<void> => {
    if (/^(?:[a-z][a-z\d+.-]*:|\/\/)/i.test(address)) return;
    const target = posix.join(
      address.startsWith('/') ? '.' : posix.dirname(from),
      address.split(/[?#]/)[0] ?? '',
    );
    if (read.has(target) || target.startsWith('..')) return;
    read.add(target);
    const location = await files.locate(target);
    if (!('kind' in location) || location.kind !== 'file') return;
    const css = await files.read(target);
    into.push(css);
    for (const [, next] of css.matchAll(/@import\s+(?:url\()?\s*["']([^"']+)["']/g))
      await follow(target, next ?? '', into);
  };
  for (const [tag] of html.matchAll(/<link\b[^>]*>/gi)) {
    const href = /\bhref\s*=\s*["']([^"']+)["']/i.exec(tag)?.[1];
    if (!/\brel\s*=\s*["']?stylesheet/i.test(tag) || !href) continue;
    const css: string[] = [];
    await follow(file, href, css);
    sheets.push({ href, css });
  }
  return sheets;
}

/** A hash of a page and the local style sheets it links, so a change of colour or spacing counts as a change. */
async function version(files: ProjectFiles, file: string, html: string): Promise<string> {
  const sheets = await linkedSheets(files, file, html);
  return hash(html + sheets.flatMap((sheet) => sheet.css).join(''));
}

/** `@import` and what it names, whole: a font's address may hold a semicolon. */
const IMPORT = /@import\s+(?:url\(\s*(?:"[^"]*"|'[^']*'|[^)]*)\s*\)|"[^"]*"|'[^']*')[^;]*;/g;

/**
 * A sheet and what it imports as one text: the local imports are already there, and the remote ones go first, where
 * CSS still honours them.
 */
function flattened([own = '', ...imported]: readonly string[]): string {
  const sheets = [...imported, own];
  const remote = sheets
    .flatMap((css) => css.match(IMPORT) ?? [])
    .filter((statement) => /(?:https?:)?\/\//i.test(statement));
  return [...remote, ...sheets.map((css) => css.replace(IMPORT, ''))].join('\n');
}

/**
 * The text of the linked sheets that calm motion for a device that asks for less. A page opened from disk may not
 * read a linked sheet's rules, so "Show motion anyway" needs the text in the copy, by the address the copy uses.
 */
async function calmingSheets(
  files: ProjectFiles,
  file: string,
  html: string,
  folder: string,
): Promise<string> {
  const calming = (await linkedSheets(files, file, html)).flatMap(({ href, css }) => {
    if (!css.some((text) => text.includes('prefers-reduced-motion'))) return [];
    const text = flattened(css);
    const address = /href="([^"]*)"/.exec(rebaseHtml(`<link href="${href}">`, folder))?.[1];
    return [[address ?? href, text] as const];
  });
  if (!calming.length) return '';
  const data = JSON.stringify(Object.fromEntries(calming)).replaceAll('<', '\\u003c');
  return `<script type="application/json" id="swash-review-sheets">${data}</script>`;
}
