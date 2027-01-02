// From ../prism src/data/store.ts at e84c223. Changed: knowledge comes from @swash/knowledge, passed in.
import { BoardInbox, FeedbackInbox, KitInbox } from '../schemas/feedbackInbox';
import { InterfaceContract } from '../schemas/interfaceContract';
import { UserFlow } from '../schemas/userFlow';
import { readStates, readSteps } from './structuredProse';
import { FeedbackNote } from '../schemas/feedback';
import { readSections, sectionText } from './sections';
import { parseFrontMatter } from './frontMatter';
import type { Entry as KnowledgeEntry } from '@swash/knowledge';
import { Brief, ArtifactManifest } from '../schemas/artifact';
import {
  BOARD_FILE,
  TUNE_FILE,
  CSS_FILE,
  MAP_FILE,
  STRESS_FILE,
  REVIEW_FILE,
  TOKEN_FILE,
  THEME_FILE,
  RESOLVER_FILE,
  isGenerated,
} from './generatedFiles';
import path from 'node:path';
import { parse } from 'parse5';
import { parse as parseYaml } from 'yaml';
import type { z } from 'zod';
import { DesignError } from '../errors';
import type { Coverage } from '../schemas/coverage';
import { ComponentEntry } from '../schemas/componentEntry';
import { DecisionNote } from '../schemas/decisionNote';
import { DesignEntry, type Problem } from '../schemas/designFolder';
import { PageControls, controlsFile, stalePlace } from '../schemas/pageControls';
import { VideoPlan, planFile } from '../schemas/videoPlan';
import { SwashJson } from '../schemas/swashJson';
import { DesignReasons, NAMED_DEFAULTS } from '../schemas/reasons';
import { Slug } from '../schemas/slug';
import {
  type KnownDetector,
  type ProjectRule,
  type Rule,
  RuleOverride,
  RuleRecord,
} from '../schemas/rule';
import { compareText, type ListedFile, type ProjectFiles } from './projectFiles';
import { parseTokens } from './tokens';
import { replacementLoops } from './decisions';
import { earlierNames } from './earlierNames';

const FOLDER = 'design';
const SETTINGS = `${FOLDER}/swash.json`;
const ENTRY_KINDS = new Set(['components', 'contracts', 'flows', 'playbooks']);
const NO_FORMAT_YET = ['DESIGN.md', 'css/', 'board/', 'brand/', 'checks/'];

type Format =
  | 'feedback'
  | 'feedback-before'
  | 'feedback-inbox'
  | 'brief'
  | 'artifact-manifest'
  | 'artifact'
  | 'page-controls'
  | 'video-plan'
  | 'swash-json'
  | 'decision-note'
  | 'interface-contract'
  | 'user-flow'
  | 'component-entry'
  | 'design-entry'
  | 'design-tokens'
  | 'rule-layer'
  | 'reasons';
type Kind = { format: Format; id: string } | { skip: string };
/** The id given to a notes file from the brand kit page; never a valid artifact id. */
const KIT_NOTES = ':kit';
/** The same, for the review page's notes. */
const PAGE_NOTES = ':page';

/** The knowledge entries a design file may name: what validation reads of the corpus. */
export type Knowledge = readonly Pick<KnowledgeEntry, 'kind' | 'id' | 'canvases'>[];

/** The design folder has problems; the message lists each as `file: field: message`. */
export class DesignFolderError extends DesignError {
  readonly problems: readonly Problem[];

  constructor(problems: readonly Problem[]) {
    const sorted = [...problems].sort(
      (a, b) => compareText(a.file, b.file) || compareFields(a.field, b.field),
    );
    const count = `${sorted.length} problem${sorted.length === 1 ? '' : 's'}`;
    super(
      [
        `The design folder has ${count}, so nothing was checked:`,
        ...sorted.map((p) => `${p.file}: ${p.field}: ${p.message}`),
      ].join('\n'),
    );
    this.problems = sorted;
  }
}

export function isDesignFile(file: string): boolean {
  return file.startsWith(`${FOLDER}/`);
}

/** Whether a check's paths take in the whole design folder (the default scope does). */
export function coversDesignFolder(paths: readonly string[] | undefined): boolean {
  if (paths === undefined) return true;
  return paths.some((p) => {
    const normal = path.posix.normalize(p.replaceAll('\\', '/')).replace(/\/$/, '');
    return normal === '.' || normal === FOLDER;
  });
}

/**
 * Validates the design files in scope. Returns their coverage, or throws a DesignFolderError
 * listing every problem. Nothing outside the project is read.
 */
export async function validateDesign(
  files: ProjectFiles,
  listed: readonly ListedFile[],
  wholeFolder: boolean,
  shipped: readonly Rule[],
  detectors: ReadonlyMap<string, KnownDetector>,
  readKnowledge: () => Knowledge,
): Promise<Pick<Coverage, 'read' | 'skipped'> & { rules: ProjectRule[] }> {
  // Before anything is read: a folder with the earlier names gets only the renames, not what follows from them.
  const earlier = await earlierNames(files);
  if (earlier) throw new DesignFolderError([earlier]);
  const coverage: Pick<Coverage, 'read' | 'skipped'> & { rules: ProjectRule[] } = {
    read: [],
    skipped: [],
    rules: [],
  };
  const problems: Problem[] = [];
  const tokenFiles: { file: string; data: unknown }[] = [];
  const knowledge = listed.some(
    ({ file }) =>
      file === 'design/brand/brief.md' || /^design\/work\/[^/]+\/manifest\.json$/.test(file),
  )
    ? readKnowledge()
    : [];
  for (const { file, unreadable } of listed) {
    if (
      (CSS_FILE.test(file) ||
        MAP_FILE.test(file) ||
        file === RESOLVER_FILE ||
        file === BOARD_FILE ||
        TUNE_FILE.test(file) ||
        STRESS_FILE.test(file) ||
        REVIEW_FILE.test(file)) &&
      unreadable === undefined
    ) {
      if (isGenerated(file, await files.read(file)))
        coverage.read.push({
          file,
          format:
            file === BOARD_FILE ||
            TUNE_FILE.test(file) ||
            STRESS_FILE.test(file) ||
            REVIEW_FILE.test(file)
              ? 'generated-board'
              : MAP_FILE.test(file)
                ? 'generated-map'
                : 'generated-css',
        });
      else coverage.skipped.push({ file, reason: 'not a generated file' });
      continue;
    }
    const kind = classify(file);
    // A page is an artifact only with its manifest beside it; alone it is still work in flight.
    if (
      'format' in kind &&
      kind.format === 'artifact' &&
      !listed.some((other) => other.file === `${file.slice(0, -'index.html'.length)}manifest.json`)
    ) {
      coverage.skipped.push({ file, reason: 'work in flight is not validated' });
      continue;
    }
    if ('skip' in kind) {
      coverage.skipped.push({ file, reason: unreadable ?? kind.skip });
      continue;
    }
    if (unreadable !== undefined) {
      problems.push({ file, field: '(file)', message: `cannot be read: ${unreadable}` });
      continue;
    }
    if (
      kind.id !== '' &&
      kind.id !== KIT_NOTES &&
      kind.id !== PAGE_NOTES &&
      !Slug.safeParse(kind.id).success
    ) {
      problems.push({
        file,
        field: '(file)',
        message: 'has a file name that is not an id; use lower case words joined by hyphens',
      });
      coverage.read.push({ file, format: kind.format });
      continue;
    }
    const text = await files.read(file);
    let found: FieldProblem[];
    if (kind.format === 'design-tokens') {
      const parsed = parseJson(text);
      if ('problem' in parsed) found = [parsed.problem];
      else {
        tokenFiles.push({ file, data: parsed.value });
        found = [];
      }
    } else if (kind.format === 'rule-layer') {
      const result = validateRuleLayer(text, kind.id, shipped, detectors);
      found = result.problems;
      if (result.rule !== undefined) coverage.rules.push(result.rule);
    } else if (kind.format === 'brief' || kind.format === 'artifact-manifest') {
      found = await validateArtifact(kind.format, text, kind.id, file, files, knowledge);
    } else {
      found = await VALIDATORS[kind.format](text, kind.id, files, readKnowledge);
    }
    problems.push(...found.map((p) => ({ file, ...p })));
    coverage.read.push({ file, format: kind.format });
  }
  for (const entry of coverage.read.filter((item) => item.format === 'feedback')) {
    const parsed = parseFrontMatter(await files.read(entry.file), '');
    if ('problem' in parsed) continue;
    const note = FeedbackNote.safeParse(parsed.data);
    if (!note.success) continue;
    const before = entry.file.replace(/\.md$/, '.before.html');
    const location = await files.locate(before);
    const exists = 'kind' in location && location.kind === 'file';
    const target = note.data.target;
    const served = 'route' in target ? routeFile(target.route) : undefined;
    const route = served ? await files.locate(served) : undefined;
    const needsCopy = 'artifact' in target || (route && 'kind' in route && route.kind === 'file');
    if (needsCopy && note.data.status !== 'open' && !exists)
      problems.push({
        file: before,
        field: '(file)',
        message: 'is required for a changed note on an artifact or HTML file',
      });
  }
  for (const entry of coverage.read.filter((item) => item.format === 'feedback-before')) {
    const noteFile = entry.file.replace(/\.before\.html$/, '.md');
    const location = await files.locate(noteFile);
    if (!('kind' in location) || location.kind !== 'file') {
      problems.push({ file: entry.file, field: '(file)', message: 'needs a note beside it' });
      continue;
    }
  }
  problems.push(...(await reasonRuleProblems(files, coverage, shipped)));
  problems.push(...(await supersedesProblems(files, coverage)));
  const main = parseTokens(tokenFiles.filter(({ file }) => TOKEN_FILE.test(file)));
  problems.push(...main.problems);
  const settingsFile = listed.find((item) => item.file === SETTINGS && !item.unreadable);
  const settingsData = settingsFile ? parseJson(await files.read(SETTINGS)) : undefined;
  const settings =
    settingsData && 'value' in settingsData ? SwashJson.safeParse(settingsData.value) : undefined;
  const mainTheme = settings?.success ? (settings.data.theme ?? 'light') : 'light';
  const themes = new Map<string, typeof tokenFiles>();
  for (const { file } of listed) {
    if (/^design\/tokens\/themes\/[^/]+$/.test(file))
      problems.push({
        file,
        field: '(file)',
        message: 'must be inside a theme folder, such as themes/dark/',
      });
    const match = /^design\/tokens\/themes\/([^/]+)\//.exec(file);
    if (!match) continue;
    const name = match[1] ?? '';
    const folder = `design/tokens/themes/${name}`;
    if (!problems.some((p) => p.file === folder && p.field === '(folder)')) {
      if (!/^[a-z][a-z0-9-]*$/.test(name))
        problems.push({
          file: folder,
          field: '(folder)',
          message:
            'is not a valid theme name; use lower case letters, digits and -, starting with a letter',
        });
      else if (name === mainTheme)
        problems.push({
          file: folder,
          field: '(folder)',
          message: `is the main theme (swash.json theme is "${mainTheme}"); its values belong in design/tokens/`,
        });
    }
  }
  for (const item of tokenFiles.filter(({ file }) => THEME_FILE.test(file))) {
    const name = THEME_FILE.exec(item.file)?.[1] ?? '';
    themes.set(name, [...(themes.get(name) ?? []), item]);
  }
  for (const items of themes.values()) {
    const parsed = parseTokens(items, main.tokens);
    problems.push(...parsed.problems);
    for (const token of parsed.tokens) {
      const original = main.tokens.find((t) => t.path === token.path);
      if (!original)
        problems.push({
          file: token.file,
          field: token.path,
          message: 'is not in the main theme; a theme can only change tokens the main theme has',
        });
      else if (token.type && original.type && token.type !== original.type)
        problems.push({
          file: token.file,
          field: token.path,
          message: `is a ${token.type} here but a ${original.type} in the main theme`,
        });
    }
  }
  if (wholeFolder && listed.length > 0 && !listed.some((l) => l.file === SETTINGS)) {
    problems.push({
      file: SETTINGS,
      field: '(file)',
      message: 'is missing; a design folder needs one, and {} is enough',
    });
  }
  if (problems.length > 0) throw new DesignFolderError(problems);
  return coverage;
}

/**
 * A decision note's `supersedes` must name another note that exists, only one note may replace a given note, and
 * notes must not replace each other in a loop, since only one choice can stand. The target is looked up on disk,
 * so a run over some paths still finds it; two claims and loops are found among the notes this run read.
 */
async function supersedesProblems(
  files: ProjectFiles,
  coverage: Pick<Coverage, 'read'>,
): Promise<Problem[]> {
  const claims: { file: string; target: string }[] = [];
  for (const { file } of coverage.read.filter((item) => item.format === 'decision-note')) {
    const parsed = parseFrontMatter(await files.read(file), '');
    const note = 'problem' in parsed ? undefined : DecisionNote.safeParse(parsed.data);
    if (note?.success && note.data.supersedes !== undefined)
      claims.push({ file, target: note.data.supersedes });
  }
  const problems: Problem[] = [];
  const loops = replacementLoops(
    claims.map(({ file, target }) => ({
      id: path.posix.basename(file, '.md'),
      supersedes: target,
    })),
  );
  for (const { file, target } of claims) {
    const loop = loops.find((ids) => ids.includes(path.posix.basename(file, '.md')));
    if (loop && loop.length > 1)
      problems.push({
        file,
        field: 'supersedes',
        message: `is part of a loop of notes that replace each other (${loop.join(', ')}), so no choice stands; one of them must replace none`,
      });
    // A note copied from the one it replaces can keep that note's id here; it would read as replaced by itself.
    if (file === `${FOLDER}/decisions/${target}.md`) {
      problems.push({
        file,
        field: 'supersedes',
        message: `names "${target}", the note itself; name the earlier note it replaces`,
      });
      continue;
    }
    const location = await files.locate(`${FOLDER}/decisions/${target}.md`);
    if (!('kind' in location) || location.kind !== 'file')
      problems.push({
        file,
        field: 'supersedes',
        message: `names "${target}", but no note in design/decisions/ has that id`,
      });
    for (const other of claims.filter((c) => c.target === target && c.file !== file))
      problems.push({
        file,
        field: 'supersedes',
        message: `names "${target}", which ${other.file} also replaces; only one note can replace it`,
      });
  }
  return problems;
}

/**
 * A reason in design/reasons.md must name a named default, shipped or the project's own; it is checked once the
 * whole folder is read, since the project's rules may come after it.
 */
async function reasonRuleProblems(
  files: ProjectFiles,
  coverage: Pick<Coverage, 'read'> & { rules: ProjectRule[] },
  shipped: readonly Rule[],
): Promise<Problem[]> {
  const entry = coverage.read.find((item) => item.format === 'reasons');
  if (!entry) return [];
  const parsed = parseFrontMatter(await files.read(entry.file), 'reasons');
  const reasons = 'problem' in parsed ? undefined : DesignReasons.safeParse(parsed.data);
  if (!reasons?.success) return [];
  const named = [
    ...new Set(
      [...shipped.map((rule) => rule.record), ...coverage.rules]
        .filter((rule) => 'family' in rule && rule.family === NAMED_DEFAULTS)
        .map((rule) => rule.id),
    ),
  ].sort(compareText);
  return reasons.data.defaults.flatMap(({ rule }, index) =>
    named.includes(rule)
      ? []
      : [
          {
            file: entry.file,
            field: `defaults.${index}.rule`,
            message: `is not a named default; the named defaults are ${named.join(', ')}`,
          },
        ],
  );
}

/** The project file a static route serves: an HTML file, or a folder's index.html. */
export function routeFile(route: string): string | undefined {
  const file = route.replace(/^\//, '');
  if (/[?#]/.test(file)) return undefined;
  if (file === '' || file.endsWith('/')) return `${file}index.html`;
  return /\.html?$/i.test(file) ? file : undefined;
}

/** A component's sample, by its path in design/: the page that shows it, which `apply` takes with its entry. */
export const COMPONENT_SAMPLE = /^components\/[a-z0-9]+(?:-[a-z0-9]+)*\.html$/;

function classify(file: string): Kind {
  const inner = file.slice(FOLDER.length + 1);
  if (inner.startsWith('history/')) return { skip: 'a kept round, which the board tool writes' };
  if (inner.startsWith('feedback/inbox/')) {
    if (/^feedback\/inbox\/kit-\d{8}-\d{6}\.json$/.test(inner))
      return { format: 'feedback-inbox', id: KIT_NOTES };
    if (/^feedback\/inbox\/notes-\d{8}-\d{6}\.json$/.test(inner))
      return { format: 'feedback-inbox', id: PAGE_NOTES };
    const inbox = /^feedback\/inbox\/review-(.+)-\d{8}-\d{6}\.json$/.exec(inner);
    if (inbox) return { format: 'feedback-inbox', id: inbox[1] ?? '' };
    return inner.endsWith('.json')
      ? { format: 'feedback-inbox', id: '' }
      : { skip: 'not a review notes file' };
  }
  const before = /^feedback\/([^/]+)\.before\.html$/.exec(inner);
  if (before) return { format: 'feedback-before', id: before[1] ?? '' };
  if (inner === 'brand/brief.md') return { format: 'brief', id: 'brief' };
  const work = /^work\/([^/]+)\/(manifest\.json|index\.html)$/.exec(inner);
  if (work)
    return {
      format: work[2] === 'manifest.json' ? 'artifact-manifest' : 'artifact',
      id: work[1] ?? '',
    };
  const controls = /^work\/([^/]+)\/controls\.json$/.exec(inner);
  if (controls) return { format: 'page-controls', id: controls[1] ?? '' };
  const video = /^work\/([^/]+)\/plan\.json$/.exec(inner);
  if (video) return { format: 'video-plan', id: video[1] ?? '' };
  if (inner === 'swash.json') return { format: 'swash-json', id: '' };
  if (inner === 'reasons.md') return { format: 'reasons', id: 'reasons' };
  const entry = /^([a-z]+)\/([^/]+)\.md$/.exec(inner);
  const [, folder = '', id = ''] = entry ?? [];
  if (folder === 'feedback') return { format: 'feedback', id };
  if (folder === 'contracts') return { format: 'interface-contract', id };
  if (folder === 'flows') return { format: 'user-flow', id };
  if (folder === 'components') return { format: 'component-entry', id };
  if (folder === 'decisions') return { format: 'decision-note', id };
  if (ENTRY_KINDS.has(folder)) return { format: 'design-entry', id };
  const rule = /^rules\/([^/]+)\.yaml$/.exec(inner);
  if (rule) return { format: 'rule-layer', id: rule[1] ?? '' };
  if (TOKEN_FILE.test(file) || THEME_FILE.test(file)) return { format: 'design-tokens', id: '' };
  if (COMPONENT_SAMPLE.test(inner))
    return { skip: 'a component specimen, shown on the brand kit page' };
  if (inner.startsWith('work/')) return { skip: 'work in flight is not validated' };
  if (NO_FORMAT_YET.some((prefix) => inner === prefix || inner.startsWith(prefix))) {
    return { skip: 'no format for this design file yet' };
  }
  return { skip: 'not a known design file' };
}

/**
 * The start of design/reasons.md, said in one line, since a person writing the file as prose has not seen it: the
 * first installed run wrote prose and only `apply` refused it.
 */
const REASONS_TEMPLATE =
  'start it with "---", "id: reasons", "defaults: []" (or, for each named default the design keeps, "  - rule: <rule id>" with "    source: <brand, aesthetic, sector or brief>" and "    reason: <why>"), then "---", and write the other choices and their reasons as prose after it';

type FieldProblem = Omit<Problem, 'file'>;
type Validator = (
  text: string,
  id: string,
  files: ProjectFiles,
  readKnowledge: () => Knowledge,
) => FieldProblem[] | Promise<FieldProblem[]>;

/** The timings that are no longer of the frames their video has. */
async function staleTimings(
  { timing = [] }: BoardInbox,
  files: ProjectFiles,
): Promise<FieldProblem[]> {
  const problems: FieldProblem[] = [];
  for (const [index, { artifact, frames }] of timing.entries()) {
    const file = planFile(artifact);
    const there = 'kind' in (await files.locate(file)) ? parseJson(await files.read(file)) : {};
    const plan = 'value' in there ? VideoPlan.safeParse(there.value).data : undefined;
    const ids = (list: readonly { id: string }[]) =>
      list
        .map(({ id }) => id)
        .sort()
        .join();
    if (!plan || ids(plan.frames) !== ids(frames))
      problems.push({
        field: `timing.${index}`,
        message: `is not of the frames ${file} has now`,
      });
  }
  return problems;
}

/** The versions to be made real whose sliders are not as the person had them, each by the slider's name. */
async function stalePlaces({ notes }: BoardInbox, files: ProjectFiles): Promise<FieldProblem[]> {
  const problems: FieldProblem[] = [];
  for (const [index, { page, request, sliders = [] }] of notes.entries()) {
    // On any other note, where the sliders were is only what the person was looking at.
    if (request?.kind !== 'make-real' || page === undefined) continue;
    const file = controlsFile(page);
    const there = 'kind' in (await files.locate(file)) ? parseJson(await files.read(file)) : {};
    const now = 'value' in there ? PageControls.safeParse(there.value).data : undefined;
    for (const [at, place] of sliders.entries()) {
      const message = stalePlace(place, page, now);
      if (message) problems.push({ field: `notes.${index}.sliders.${at}`, message });
    }
  }
  return problems;
}

/** The same plan with a second wherever a frame rests none. */
const withSomeRest = (plan: unknown): unknown => {
  const frames = (plan as { frames?: unknown } | null)?.frames;
  return Array.isArray(frames)
    ? {
        ...(plan as object),
        frames: frames.map((frame: { rest?: unknown }) => ({ ...frame, rest: frame.rest || 1 })),
      }
    : plan;
};

/**
 * The frames with no picture, and the words a picture doesn't show. A plan with no index.html yet is an outline,
 * which has no pictures to be missing.
 */
async function pictureProblems(
  { frames }: VideoPlan,
  video: string,
  files: ProjectFiles,
): Promise<FieldProblem[]> {
  const page = `design/work/${video}/index.html`;
  if (!('kind' in (await files.locate(page)))) return [];
  const pictures = picturesById(await files.read(page));
  const problems: FieldProblem[] = [];
  for (const [index, { id, words, out }] of frames.entries()) {
    if (out) continue;
    const shown = pictures.get(id);
    if (shown === undefined) {
      problems.push({
        field: `frames.${index}`,
        message: `frame "${id}" needs a picture: an element with id="${id}" in ${page}`,
      });
      continue;
    }
    for (const said of words.filter((said) => !shown.includes(squeezed(said))))
      problems.push({
        field: `frames.${index}.words`,
        message: `frame "${id}" says "${said}", which its picture doesn't show`,
      });
  }
  return problems;
}

/** Each frame's picture by its id, as its words read with the spaces and line breaks taken out. */
function picturesById(html: string): Map<string, string> {
  type Node = {
    nodeName: string;
    value?: string;
    attrs?: { name: string; value: string }[];
    childNodes?: Node[];
  };
  const textOf = (node: Node): string =>
    node.nodeName === '#text' ? (node.value ?? '') : (node.childNodes ?? []).map(textOf).join('');
  const found = new Map<string, string>();
  const visit = (node: Node) => {
    const id = node.attrs?.find(({ name }) => name === 'id')?.value;
    if (id !== undefined) found.set(id, squeezed(textOf(node)));
    for (const child of node.childNodes ?? []) visit(child);
  };
  visit(parse(html) as Node);
  return found;
}
const squeezed = (text: string) =>
  text
    .replace(/\s+/g, '')
    .toLowerCase()
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201c\u201d]/g, '"');

const VALIDATORS: Record<
  Exclude<Format, 'rule-layer' | 'brief' | 'artifact-manifest'>,
  Validator
> = {
  artifact: () => [],
  'feedback-before': () => [],
  'feedback-inbox': async (text, id, files) => {
    const parsed = parseJson(text);
    if ('problem' in parsed) return [parsed.problem];
    if (id === KIT_NOTES) return schemaProblems(KitInbox, parsed.value);
    if (id === PAGE_NOTES) {
      const problems = schemaProblems(BoardInbox, parsed.value);
      if (problems.length) return problems;
      const sent = BoardInbox.parse(parsed.value);
      return [...(await stalePlaces(sent, files)), ...(await staleTimings(sent, files))];
    }
    const problems = schemaProblems(FeedbackInbox, parsed.value);
    if (!id)
      problems.push({
        field: '(file)',
        message:
          'must be named notes-<stamp>.json, review-<artifact>-<stamp>.json or kit-<stamp>.json',
      });
    else if ((parsed.value as Record<string, unknown>).artifact !== id)
      problems.push({ field: 'artifact', message: 'must match the artifact in the file name' });
    return problems;
  },
  feedback: (text, id) => {
    const parsed = parseFrontMatter(text, id);
    if ('problem' in parsed) return [parsed.problem];
    const problems = [...schemaProblems(FeedbackNote, parsed.data), ...idProblems(parsed.data, id)];
    const data = parsed.data as Record<string, unknown>;
    if (data.status === 'accepted' && data.accepted === undefined)
      problems.push({ field: 'accepted', message: 'is required when accepted' });
    if (data.status !== 'accepted' && data.accepted !== undefined)
      problems.push({ field: 'accepted', message: 'is only allowed when accepted' });
    const sections = readSections(parsed.body);
    const noteIndex = sections.findIndex((section) => section.title === 'Note');
    const changeIndex = sections.findIndex((section) => section.title === 'Change');
    if (changeIndex !== -1 && noteIndex !== -1 && changeIndex < noteIndex)
      problems.push({ field: 'Change', message: 'must come after Note' });
    if (!sectionText(sections, 'Note'))
      problems.push({ field: 'Note', message: 'is required and must not be empty' });
    if (
      (data.status === 'changed' || data.status === 'accepted') &&
      !sectionText(sections, 'Change')
    )
      problems.push({ field: 'Change', message: 'is required and must not be empty' });
    if (data.status === 'open' && sectionText(sections, 'Change'))
      problems.push({ field: 'Change', message: 'must be empty while open' });
    return problems;
  },
  'swash-json': async (text, _id, files, readKnowledge) => {
    const data = parseJson(text);
    if ('problem' in data) return [data.problem];
    const problems = schemaProblems(SwashJson, data.value);
    if (problems.length > 0) return problems;
    const { layers = [], pages = [], media = [] } = SwashJson.parse(data.value);
    const found = await pathProblems('layers', layers, (p) => folderProblem(p, files));
    const knowledge = pages.some((page) => !page.widths) ? readKnowledge() : [];
    for (const [index, page] of pages.entries()) {
      if (page.file) {
        const issue = outsideProblem(page.file);
        const location = issue ? undefined : await files.locate(page.file);
        if (issue || !location || !('kind' in location) || location.kind !== 'file')
          found.push({
            field: `pages.${index}.file`,
            message: issue ?? 'must name an existing file',
          });
      }
      if (
        !page.widths &&
        !knowledge.some((entry) => entry.kind === 'medium' && media.includes(entry.id))
      )
        found.push({
          field: `pages.${index}.widths`,
          message: 'needs widths, because swash.json names no known medium',
        });
    }
    return found;
  },
  'page-controls': async (text, id, files) => {
    const data = parseJson(text);
    if ('problem' in data) return [data.problem];
    const problems = schemaProblems(PageControls, data.value);
    if (problems.length > 0) return problems;
    if (PageControls.parse(data.value).page !== id)
      return [{ field: 'page', message: `must be "${id}", the folder it is in` }];
    const place = await files.locate(SETTINGS);
    if (!('kind' in place)) return [];
    const settings = parseJson(await files.read(SETTINGS));
    const listed = 'value' in settings ? SwashJson.safeParse(settings.value) : undefined;
    // Broken settings are reported as their own problem.
    return !listed?.success || listed.data.pages?.some((page) => page.id === id)
      ? []
      : [{ field: 'page', message: `"${id}" is not a page listed in ${SETTINGS}` }];
  },
  'video-plan': async (text, id, files) => {
    // Another kind of work may keep a plan.json of its own.
    const manifest = `design/work/${id}/manifest.json`;
    const about =
      'kind' in (await files.locate(manifest)) ? parseJson(await files.read(manifest)) : {};
    if (!('value' in about) || ArtifactManifest.safeParse(about.value).data?.medium !== 'video')
      return [];
    const data = parseJson(text);
    if ('problem' in data) return [data.problem];
    const problems = schemaProblems(VideoPlan, data.value);
    // Pictures are looked for in a plan that reads, or one whose only gaps are frames that rest no time.
    const plan = VideoPlan.safeParse(withSomeRest(data.value)).data;
    return plan ? [...problems, ...(await pictureProblems(plan, id, files))] : problems;
  },
  'decision-note': (text, id) => {
    const parsed = parseFrontMatter(text, id);
    if ('problem' in parsed) return [parsed.problem];
    const problems = [...schemaProblems(DecisionNote, parsed.data), ...idProblems(parsed.data, id)];
    if (parsed.body.trim() === '') {
      problems.push({ field: '(body)', message: 'must say why, in prose after the front matter' });
    }
    if (problems.length > 0) return problems;
    return pathProblems('files', DecisionNote.parse(parsed.data).files);
  },
  'component-entry': async (text, id) => {
    const parsed = parseFrontMatter(text, id);
    if ('problem' in parsed) return [parsed.problem];
    const problems = [
      ...schemaProblems(ComponentEntry, parsed.data),
      ...idProblems(parsed.data, id),
    ];
    if (problems.length) return problems;
    const { code } = ComponentEntry.parse(parsed.data);
    const paths = code === undefined ? [] : await pathProblems('code', [code]);
    return paths.map((p) => ({ ...p, field: 'code' }));
  },
  'interface-contract': (text, id) => {
    const parsed = parseFrontMatter(text, id);
    if ('problem' in parsed) return [parsed.problem];
    const problems = [
      ...schemaProblems(InterfaceContract, parsed.data),
      ...idProblems(parsed.data, id),
    ];
    const sections = readSections(parsed.body);
    for (const field of ['States', 'Keyboard and focus', 'Announcements', 'Failure and recovery'])
      if (!sectionText(sections, field))
        problems.push({ field, message: 'is required and must not be empty' });
    const textStates = sectionText(sections, 'States');
    if (textStates) {
      const table = readStates(textStates);
      const named = 'the columns State, Trigger, Shows, Actions and Exit, in that order';
      if (!table.found) problems.push({ field: 'States', message: `needs a table with ${named}` });
      else if (table.wrong)
        problems.push({
          field: 'States',
          message: `needs ${named}; "${table.wrong}" is missing or out of place`,
        });
      else if (table.extra)
        problems.push({ field: 'States', message: `needs ${named}, and no column after Exit` });
      else if (!table.validSeparator)
        problems.push({ field: 'States', message: 'needs a table with a separator' });
      else if (!table.rows.length)
        problems.push({ field: 'States', message: 'needs at least one row' });
      else
        for (const [index, row] of table.rows.entries())
          for (const [columnIndex, column] of table.columns.entries())
            if (!row[columnIndex])
              problems.push({
                field: `States.${index + 1}.${column}`,
                message: 'must not be empty',
              });
    }
    return problems;
  },
  'user-flow': async (text, id, files) => {
    const parsed = parseFrontMatter(text, id);
    if ('problem' in parsed) return [parsed.problem];
    const problems = [...schemaProblems(UserFlow, parsed.data), ...idProblems(parsed.data, id)];
    const sections = readSections(parsed.body);
    for (const field of ['Goal', 'Steps', 'Failure paths'])
      if (!sectionText(sections, field))
        problems.push({ field, message: 'is required and must not be empty' });
    const steps = sectionText(sections, 'Steps');
    if (steps && !readSteps(steps).length)
      problems.push({ field: 'Steps', message: 'needs a numbered item' });
    const flow = UserFlow.safeParse(parsed.data);
    if (flow.success)
      for (const field of ['components', 'contracts'] as const)
        for (const [index, name] of (flow.data[field] ?? []).entries()) {
          const found = await files.locate(`design/${field}/${name}.md`);
          if (!('kind' in found) || found.kind !== 'file')
            problems.push({ field: `${field}.${index}`, message: `"${name}" has no file` });
        }
    return problems;
  },
  'design-entry': (text, id) => {
    const parsed = parseFrontMatter(text, id);
    if ('problem' in parsed) return [parsed.problem];
    return [...schemaProblems(DesignEntry, parsed.data), ...idProblems(parsed.data, id)];
  },
  reasons: (text, id) => {
    const parsed = parseFrontMatter(text, id);
    if (!('problem' in parsed)) return schemaProblems(DesignReasons, parsed.data);
    return [{ ...parsed.problem, message: `${parsed.problem.message}; ${REASONS_TEMPLATE}` }];
  },
  'design-tokens': (text) => {
    const data = parseJson(text);
    return 'problem' in data ? [data.problem] : [];
  },
};

async function validateArtifact(
  format: 'brief' | 'artifact-manifest',
  text: string,
  id: string,
  file: string,
  files: ProjectFiles,
  knowledge: Knowledge,
): Promise<FieldProblem[]> {
  const parsed = format === 'brief' ? parseFrontMatter(text, id) : parseJson(text);
  if ('problem' in parsed) return [parsed.problem];
  const data = 'data' in parsed ? parsed.data : parsed.value;
  const schema = format === 'brief' ? Brief : ArtifactManifest;
  const problems = [...schemaProblems(schema, data), ...idProblems(data, id)];
  const value = data as Record<string, unknown>;
  const check = (field: string, kind: string, item: unknown) => {
    if (
      typeof item === 'string' &&
      !knowledge.some((entry) => entry.kind === kind && entry.id === item)
    )
      problems.push({ field, message: `"${item}" is not a known ${kind}` });
  };
  if (format === 'brief') {
    for (const [field, kind] of [
      ['registers', 'register'],
      ['media', 'medium'],
    ] as const) {
      if (Array.isArray(value[field]))
        for (const [index, item] of value[field].entries()) check(`${field}.${index}`, kind, item);
    }
  } else {
    for (const kind of ['medium', 'register', 'aesthetic', 'lens']) check(kind, kind, value[kind]);
    const medium = knowledge.find((entry) => entry.kind === 'medium' && entry.id === value.medium);
    if (
      medium &&
      typeof value.canvas === 'string' &&
      !(medium.canvases ?? []).some((canvas) => canvas.name === value.canvas)
    )
      problems.push({ field: 'canvas', message: 'is not a canvas of the medium' });
    if (typeof value.decision === 'string' && Slug.safeParse(value.decision).success) {
      const decision = await files.locate(`design/decisions/${value.decision}.md`);
      if (!('kind' in decision) || decision.kind !== 'file')
        problems.push({ field: 'decision', message: 'is not a decision note' });
    }
    const folder = file.slice(0, file.lastIndexOf('/'));
    const isFile = async (name: string) => {
      const found = await files.locate(`${folder}/${name}`);
      return 'kind' in found && found.kind === 'file';
    };
    // A video is read and changed as an outline before any frame is drawn.
    const outline = value.medium === 'video' && (await isFile('plan.json'));
    if (!outline && !(await isFile('index.html')))
      problems.push({ field: '(file)', message: 'needs index.html beside it' });
  }
  return problems;
}

function validateRuleLayer(
  text: string,
  id: string,
  shipped: readonly Rule[],
  detectors: ReadonlyMap<string, KnownDetector>,
): { problems: FieldProblem[]; rule?: ProjectRule } {
  let data: unknown;
  try {
    data = parseYaml(text);
  } catch (error) {
    return { problems: [{ field: '(file)', message: `is not valid YAML: ${firstLine(error)}` }] };
  }
  if (!isMapping(data))
    return { problems: [{ field: '(file)', message: 'must be a mapping of fields' }] };
  const written = data as Record<string, unknown>;
  const original = shipped.find((rule) => rule.record.id === written.id)?.record;
  const problems = idProblems(data, id);
  if (original) {
    problems.push(
      ...schemaProblems(RuleOverride, data).map((problem) =>
        problem.message === 'is not a known field'
          ? {
              ...problem,
              message: 'is not a field an override may change; only params, guidance and off',
            }
          : problem,
      ),
    );
    if (written.off !== undefined && original.tier === 'floor')
      problems.push({
        field: 'off',
        message: 'is a floor rule, which cannot be switched off; it may only be tightened',
      });
    if (isMapping(written.params)) {
      for (const [key, value] of Object.entries(written.params)) {
        const field = `params.${key}`;
        if (!Object.hasOwn(original.params, key)) {
          problems.push({ field, message: `is not a param of ${original.id}` });
          continue;
        }
        const base = original.params[key];
        if (Array.isArray(base)) {
          if (!Array.isArray(value)) {
            problems.push({ field, message: 'must be a list' });
            continue;
          }
          for (const [index, item] of value.entries()) {
            if (base.length > 0 && typeof item !== typeof base[0]) {
              problems.push({
                field: `${field}.${index}`,
                message:
                  typeof base[0] === 'string' ? 'must be text' : `must be a ${typeof base[0]}`,
              });
            } else if (
              original.tier === 'floor' &&
              original.stricter?.[key] === 'fewer' &&
              !base.includes(item)
            ) {
              problems.push({
                field: `${field}.${index}`,
                message: `is "${String(item)}", which loosens the floor rule; it may only list items from ${base.join(', ')}`,
              });
            }
          }
        } else if (
          typeof value !== typeof base ||
          (typeof value === 'number' && !Number.isFinite(value))
        ) {
          problems.push({
            field,
            message: typeof base === 'number' ? 'must be a number' : `must be ${typeof base}`,
          });
        } else if (
          typeof value === 'number' &&
          typeof base === 'number' &&
          original.tier === 'floor'
        ) {
          const direction = original.stricter?.[key];
          if ((direction === 'higher' && value < base) || (direction === 'lower' && value > base)) {
            problems.push({
              field,
              message: `is ${value}, which loosens the floor rule; it may only be ${base} or ${direction}`,
            });
          }
        }
      }
    }
    return problems.length ? { problems } : { problems, rule: RuleOverride.parse(data) };
  }
  problems.push(...schemaProblems(RuleRecord, data));
  const parsed = RuleRecord.safeParse(data);
  if (parsed.success) {
    for (const [index, detector] of parsed.data.detectors.entries()) {
      const known = detectors.get(detector.id);
      if (known === undefined) {
        problems.push({ field: `detectors.${index}.id`, message: 'is not a detector Swash has' });
      } else if (known.kind !== detector.kind) {
        problems.push({
          field: `detectors.${index}.kind`,
          message: `must be "${known.kind}" for ${detector.id}`,
        });
      } else if (known.params !== undefined) {
        problems.push(
          ...schemaProblems(known.params, parsed.data.params).map((problem) => ({
            field: `params.${problem.field}`,
            message:
              problem.message === 'is required'
                ? `is required by ${detector.id}`
                : `${problem.message} for ${detector.id}`,
          })),
        );
      }
    }
  }
  return problems.length || !parsed.success ? { problems } : { problems, rule: parsed.data };
}

/** Parses a JSON file that must hold an object. */
function parseJson(text: string): { value: object } | { problem: FieldProblem } {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch (error) {
    return { problem: { field: '(file)', message: `is not valid JSON: ${firstLine(error)}` } };
  }
  return isMapping(value)
    ? { value }
    : { problem: { field: '(file)', message: 'must be a JSON object' } };
}

export { parseFrontMatter } from './frontMatter';

export function schemaProblems(schema: z.ZodType, data: unknown): FieldProblem[] {
  const parsed = schema.safeParse(data, { reportInput: true });
  if (parsed.success) return [];
  return parsed.error.issues.flatMap((issue) => {
    const at = issue.path.map(String);
    if (issue.code === 'unrecognized_keys') {
      return issue.keys.map((key) => ({
        field: [...at, key].join('.'),
        message: 'is not a known field',
      }));
    }
    const message =
      issue.code === 'invalid_type'
        ? issue.input === undefined || issue.input === null
          ? 'is required'
          : `must be ${KIND_WORDS[issue.expected] ?? issue.expected}`
        : issue.message;
    return [{ field: at.join('.') || '(file)', message }];
  });
}

const KIND_WORDS: Partial<Record<string, string>> = {
  string: 'text',
  array: 'a list',
  object: 'a mapping of fields',
  number: 'a number',
};

function idProblems(data: object, id: string): FieldProblem[] {
  const written = (data as { id?: unknown }).id;
  return typeof written === 'string' && written !== id
    ? [{ field: 'id', message: `must equal the file name, "${id}"` }]
    : [];
}

async function pathProblems(
  field: string,
  paths: readonly string[],
  extra?: (normal: string) => Promise<string | undefined>,
): Promise<FieldProblem[]> {
  const problems: FieldProblem[] = [];
  for (const [index, written] of paths.entries()) {
    const message = outsideProblem(written) ?? (await extra?.(path.posix.normalize(written)));
    if (message !== undefined) {
      problems.push({ field: `${field}.${index}`, message: `"${written}" ${message}` });
    }
  }
  return problems;
}

/** Decided from the text alone, so nothing outside the project is touched. */
function outsideProblem(written: string): string | undefined {
  if (written.includes('\\')) return 'must use forward slashes';
  if (path.posix.isAbsolute(written) || /^[A-Za-z]:/.test(written)) {
    return 'is outside the project; give a path relative to the project root';
  }
  const normal = path.posix.normalize(written);
  return normal === '..' || normal.startsWith('../') ? 'is outside the project' : undefined;
}

async function folderProblem(normal: string, files: ProjectFiles): Promise<string | undefined> {
  const found = await files.locate(normal);
  if ('refused' in found) {
    return found.refused === 'outside the project' ? 'is outside the project' : found.refused;
  }
  return found.kind === 'folder' ? undefined : 'is not a folder';
}

/** Text order, except that whole-number segments compare as numbers: layers.2 before layers.10. */
function compareFields(a: string, b: string): number {
  const left = a.split('.');
  const right = b.split('.');
  for (let i = 0; i < Math.min(left.length, right.length); i++) {
    const x = left[i] ?? '';
    const y = right[i] ?? '';
    const order = /^\d+$/.test(x) && /^\d+$/.test(y) ? Number(x) - Number(y) : compareText(x, y);
    if (order !== 0) return order;
  }
  return left.length - right.length;
}

function isMapping(value: unknown): value is object {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function firstLine(error: unknown): string {
  return ((error as Error).message.split('\n')[0] ?? '').trim();
}

/** Writes a prepared proposal, restoring earlier files if any write fails. */
export async function applyProposal(
  files: ProjectFiles,
  changes: ReadonlyMap<string, string | undefined>,
): Promise<void> {
  if (!files.writeDesign || !files.removeDesign)
    throw new DesignError('The project cannot write design files.');
  const before = new Map<string, string | undefined>();
  try {
    for (const [file, text] of changes) {
      const loc = await files.locate(file);
      before.set(file, 'kind' in loc && loc.kind === 'file' ? await files.read(file) : undefined);
      if (text === undefined) await files.removeDesign(file);
      else await files.writeDesign(file, text);
    }
  } catch (error) {
    for (const [file, text] of [...before].reverse()) {
      if (text === undefined) {
        const loc = await files.locate(file);
        if ('kind' in loc && loc.kind === 'file') await files.removeDesign(file);
      } else await files.writeDesign(file, text);
    }
    throw error;
  }
}
