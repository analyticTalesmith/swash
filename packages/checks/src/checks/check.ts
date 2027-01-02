// From ../prism src/logic/checks/check.ts at e84c223.
import { posix } from 'node:path';
import {
  BOARD_FILE,
  BRAND_NOTES_FILE,
  compareText,
  controlsFile,
  coversDesignFolder,
  CSS_FILE,
  DESIGN_FILE,
  MAP_FILE,
  DesignError,
  FeedbackNote,
  isDesignFile,
  isEarlierGenerated,
  isGenerated,
  KNOWN_DETECTORS,
  OFF_PARAMS,
  PageControls,
  parseFrontMatter,
  parseTokens,
  SwashJson,
  projectDesignMd,
  projectMaps,
  projectTokens,
  readReasons,
  REASONS_FILE,
  RESOLVER_FILE,
  resolveRules,
  REVIEW_FILE,
  STRESS_FILE,
  THEME_FILE,
  TOKEN_FILE,
  tokenValue,
  TUNE_FILE,
  validateDesign,
  type Coverage,
  type DefaultReason,
  type Knowledge,
  type ProjectFiles,
  type Rule,
} from '@swash/design';
import { formatHex, inGamut } from 'culori';
import type { Canvas } from '@swash/knowledge';
import { artifactMarks, isMockup, isPreview } from '../data/artifactMarks';
import { tokenValuePosition } from '../data/tokenPositions';
import { renderPlan, saveScript, validatePages, type SliderPlan } from '../render/plan';
import type { CheckInput } from '../schemas/checkInput';
import type { ScriptedPlan } from '../schemas/renderPlan';
import type { Finding } from '../schemas/finding';
import type { Verdict } from '../schemas/verdict';
import { decideResult } from '../verify/verdict';
import { cssMotionUnguarded } from './cssMotionUnguarded';
import { filmLength } from './filmLength';
import { filmWords } from './filmWords';
import { formatOf, PARSERS, STATIC_DETECTORS } from './detectors';
import { componentDrift, componentExports, variableDrift } from './drift';
import { checkVariation } from './variations';
import { expressionValues } from './expressionValues';
import { compareFeedbackPages } from './feedbackComparison';
import { acceptedDefaults, askForSource } from './namedDefaults';
import { runOffSystem } from './offSystem';
import { stalePage } from './pageStamp';
import { logoFiles, svgLiveText } from './svgLiveText';
import { sharedPages, shareTags } from './shareTags';
import type { StaticDetector } from './staticDetector';
import { staticTells } from './staticTells';

export interface CheckCollaborators {
  files: ProjectFiles;
  rules: readonly Rule[];
  script?: string;
  media: readonly { id: string; canvases: Canvas[] }[];
  knowledge: () => Knowledge;
}

interface Planned {
  rule: Rule;
  detector?: StaticDetector;
  id: string;
  formats: string[];
}

export async function check(
  input: CheckInput,
  { files, rules, script = '', media, knowledge }: CheckCollaborators,
): Promise<Verdict> {
  return (await checkWithRules(input, { files, rules, script, media, knowledge })).verdict;
}

export async function checkWithRules(
  input: CheckInput,
  { files, rules, script = '', media, knowledge }: CheckCollaborators,
): Promise<{
  verdict: Verdict;
  rules: Rule[];
  reasons: DefaultReason[];
  /** Whether a page to be rendered declares sliders. */
  hasSliders: boolean;
  /** Whether a page to be rendered is a film with a plan. */
  hasFilms: boolean;
  plan?: ScriptedPlan;
}> {
  validatePages(input.pages ?? []);
  for (const rule of rules) {
    for (const detector of rule.record.detectors) {
      const kind = KNOWN_DETECTORS.get(detector.id)?.kind;
      if (kind !== detector.kind) {
        throw new DesignError(
          `The rule "${rule.record.id}" names detector "${detector.id}" with an unknown id or wrong kind.`,
        );
      }
    }
  }
  const listed = await files.list(input.paths);
  const designFiles = listed.filter((l) => isDesignFile(l.file));
  if (input.paths !== undefined) {
    for (const folder of ['design/rules', 'design/tokens', 'design/swash.json', REASONS_FILE]) {
      const location = await files.locate(folder);
      if ('kind' in location) {
        const extra = await files.list([folder]);
        const known = new Set(designFiles.map((item) => item.file));
        designFiles.push(...extra.filter((item) => !known.has(item.file)));
      }
    }
  }
  const design = await validateDesign(
    files,
    designFiles,
    coversDesignFolder(input.paths),
    rules,
    KNOWN_DETECTORS,
    knowledge,
  );
  const tokenFiles = await Promise.all(
    designFiles
      .filter((item) => TOKEN_FILE.test(item.file))
      .map(async ({ file }) => ({ file, data: JSON.parse(await files.read(file)) as unknown })),
  );
  const tokens = parseTokens(tokenFiles).tokens;
  const themeFiles = await Promise.all(
    designFiles
      .filter((item) => THEME_FILE.test(item.file))
      .map(async ({ file }) => ({ file, data: JSON.parse(await files.read(file)) as unknown })),
  );
  const themeNames = [
    ...new Set(themeFiles.map(({ file }) => THEME_FILE.exec(file)?.[1] ?? '')),
  ].sort(compareText);
  const themeTokens = themeNames.map((name) => {
    const overrides = parseTokens(
      themeFiles.filter(({ file }) => THEME_FILE.exec(file)?.[1] === name),
      tokens,
    ).tokens;
    return tokens.map(
      (token) => overrides.find((override) => override.path === token.path) ?? token,
    );
  });
  const config = designFiles.some((item) => item.file === 'design/swash.json')
    ? SwashJson.parse(JSON.parse(await files.read('design/swash.json')))
    : {};
  const reasons = designFiles.some((item) => item.file === REASONS_FILE)
    ? readReasons(await files.read(REASONS_FILE))
    : [];
  const resolved = resolveRules(rules, design.rules);
  const selected = selectRules(input.rules, resolved);
  const accepted = acceptedDefaults(
    selected.filter((rule) => rule.off === undefined),
    reasons,
  ).sort((a, b) => compareText(a.ruleId, b.ruleId));
  const inScope = selected.filter(
    (rule) => rule.off === undefined && !accepted.some((item) => item.ruleId === rule.record.id),
  );
  const planned = planDetectors(inScope);
  const formats = new Set(planned.flatMap((p) => p.formats));

  const findings: Finding[] = [];
  const coverage: Coverage = {
    read: [...design.read],
    skipped: [...design.skipped],
    rulesRun: [],
    needsRender: [],
    needsPerson: [],
    rulesOff: selected
      .flatMap((rule) =>
        rule.off === undefined ? [] : [{ ruleId: rule.record.id, reason: rule.off }],
      )
      .sort((a, b) => compareText(a.ruleId, b.ruleId)),
    defaultsAccepted: accepted,
    rendered: [],
    unverified: [],
    omitted: [],
  };
  const ran = new Set<string>();

  if (coversDesignFolder(input.paths)) {
    for (const rule of inScope.filter((r) =>
      r.record.detectors.some((d) => d.id === 'stale-generated-file'),
    )) {
      ran.add(rule.record.id);
      // The token CSS, resolver and theme files are compared with a fresh projection. A generated page (the
      // board, tune, stress and review pages) is judged by the stamp of its inputs, never by making it again:
      // the surfaces module makes pages and depends on this one.
      const componentFiles = await Promise.all(
        designFiles
          .filter((item) => /^design\/components\/[^/]+\.md$/.test(item.file) && !item.unreadable)
          .map(async ({ file }) => ({ file, text: await files.read(file) })),
      );
      const noteOf = async (file: string) =>
        designFiles.some((item) => item.file === file && !item.unreadable)
          ? files.read(file)
          : undefined;
      const output = new Map([
        ...projectTokens([...tokenFiles, ...themeFiles], config),
        ...projectMaps(tokenFiles, componentFiles, config),
        ...projectDesignMd([...tokenFiles, ...themeFiles], componentFiles, {
          brief: await noteOf('design/brand/brief.md'),
          guidelines: await noteOf(BRAND_NOTES_FILE),
          reasons: await noteOf(REASONS_FILE),
        }),
      ]);
      const page = (file: string) =>
        file === BOARD_FILE ||
        TUNE_FILE.test(file) ||
        STRESS_FILE.test(file) ||
        REVIEW_FILE.test(file);
      const existing = new Map<string, string>();
      for (const item of designFiles.filter(
        (item) =>
          (CSS_FILE.test(item.file) ||
            MAP_FILE.test(item.file) ||
            item.file === RESOLVER_FILE ||
            page(item.file)) &&
          !item.unreadable,
      ))
        existing.set(item.file, await files.read(item.file));
      // DESIGN.md is at the repo root, outside the design folder's files. A hand-written one is the person's own
      // and is not judged; a missing one is reported like any other generated file.
      const root =
        'kind' in (await files.locate(DESIGN_FILE)) ? await files.read(DESIGN_FILE) : undefined;
      if (root !== undefined && isGenerated(DESIGN_FILE, root)) existing.set(DESIGN_FILE, root);
      const report = (file: string, message: string): void => {
        findings.push({
          ruleId: rule.record.id,
          tier: rule.record.tier,
          layer: rule.layer,
          detector: 'stale-generated-file',
          location: { file, line: 1, column: 1 },
          observed: file,
          message,
        });
      };
      for (const [file, text] of output) {
        const actual = existing.get(file);
        // Said once, below, whether or not the file is still produced.
        if (actual !== undefined && isEarlierGenerated(file, actual)) continue;
        if (file === DESIGN_FILE && root !== undefined && actual === undefined) continue;
        if (actual === undefined) report(file, 'is missing; run the project tool');
        else if (actual !== text)
          report(file, 'is stale: it does not match design/tokens; run the project tool');
      }
      for (const [file, text] of existing) {
        if (!isGenerated(file, text)) continue;
        if (isEarlierGenerated(file, text)) {
          const tool = page(file) ? 'board' : 'project';
          report(
            file,
            `is out of date: Swash wrote it under its earlier name; run the ${tool} tool to write it again`,
          );
        } else if (page(file)) {
          const problem = await stalePage(files, text);
          if (problem) report(file, problem);
        } else if (!output.has(file)) report(file, 'is no longer produced');
      }
    }
  }

  for (const { rule } of planned.filter((entry) => entry.id === 'token-colour-range')) {
    ran.add(rule.record.id);
    for (const item of design.read.filter((entry) => entry.format === 'design-tokens')) {
      const text = await files.read(item.file);
      for (const token of tokens.filter(
        (entry) => entry.file === item.file && entry.type === 'color',
      )) {
        if (typeof token.value === 'string') continue;
        const value = tokenValue(token.type, token.value, config);
        if (!value || inGamut('rgb')(value)) continue;
        const shown = formatHex(value);
        if (!shown) continue;
        findings.push({
          ruleId: rule.record.id,
          tier: rule.record.tier,
          layer: rule.layer,
          detector: 'token-colour-range',
          location: { file: item.file, ...tokenValuePosition(text, token.path) },
          observed: token.path,
          message: `is outside the colours screens show; it shows as ${shown}`,
        });
      }
    }
  }

  for (const item of design.read.filter((entry) => entry.format === 'artifact')) {
    const active = planned.filter(
      (entry) => entry.id === 'artifact-marks' && entry.formats.includes('artifact'),
    );
    if (!active.length) continue;
    const folder = item.file.slice(0, item.file.lastIndexOf('/'));
    const nearby = await files.list([folder]);
    const local = nearby.filter(
      (entry) =>
        entry.file.startsWith(`${folder}/`) &&
        entry.file.endsWith('.json') &&
        entry.file !== `${folder}/manifest.json` &&
        !entry.unreadable,
    );
    const localTokens = [];
    for (const entry of local) {
      try {
        localTokens.push({
          file: entry.file,
          data: JSON.parse(await files.read(entry.file)) as unknown,
        });
      } catch {
        /* Other work files are not validated. */
      }
    }
    const paths = new Set(
      [...tokens, ...parseTokens(localTokens).tokens].map((token) => token.path),
    );
    const componentFolder = await files.locate('design/components');
    const componentFiles =
      'kind' in componentFolder && componentFolder.kind === 'folder'
        ? await files.list(['design/components'])
        : [];
    const components = new Set(
      componentFiles
        .filter((entry) => /^design\/components\/[^/]+\.md$/.test(entry.file))
        .map((entry) => entry.file.slice('design/components/'.length, -'.md'.length)),
    );
    const ids = new Set<string>();
    for (const mark of artifactMarks(await files.read(item.file))) {
      const issues: string[] = [];
      if (mark.name === 'data-swash-id') {
        if (ids.has(mark.value)) issues.push(`element id "${mark.value}" is used twice`);
        ids.add(mark.value);
      } else if (mark.name === 'data-swash-component' && !components.has(mark.value))
        issues.push(`unknown component "${mark.value}"`);
      else if (mark.name === 'data-swash-tokens')
        for (const token of mark.value.split(/\s+/).filter(Boolean))
          if (!paths.has(token)) issues.push(`unknown token "${token}"`);
      for (const { rule } of active)
        for (const message of issues)
          findings.push({
            ruleId: rule.record.id,
            tier: rule.record.tier,
            layer: rule.layer,
            detector: 'artifact-marks',
            location: { file: item.file, line: mark.line, column: mark.column },
            observed: mark.value,
            message,
          });
    }
    for (const { rule } of active) ran.add(rule.record.id);
  }

  for (const { rule } of planned.filter((p) => p.id === 'component-code')) {
    ran.add(rule.record.id);
    for (const item of design.read.filter((entry) => entry.format === 'component-entry'))
      findings.push(...(await componentDrift(files, item.file, rule)));
  }

  const entryLocation = await files.locate('design/components');
  const componentEntries = 'kind' in entryLocation ? await files.list(['design/components']) : [];
  const entryFiles = componentEntries.filter(
    (entry) => entry.file.endsWith('.md') && !entry.unreadable,
  );
  const namedComponents = new Set<string>();
  for (const item of entryFiles) {
    const parsed = parseFrontMatter(await files.read(item.file), '');
    if (!('problem' in parsed)) {
      const entry = parsed.data as { code?: string; export?: string };
      namedComponents.add(`${entry.code}:${entry.export}`);
    }
  }
  for (const { rule, id } of planned.filter((entry) => entry.id === 'feedback-inbox')) {
    ran.add(rule.record.id);
    for (const item of design.read.filter((entry) => entry.format === 'feedback-inbox')) {
      const data = JSON.parse(await files.read(item.file)) as {
        notes: unknown[];
        choices?: unknown[];
        asks?: unknown[];
        answers?: unknown[];
      };
      const count = data.notes.length;
      const holds = [
        data.choices?.length ? 'a choice' : '',
        data.asks?.length ? 'a request about a set' : '',
        data.answers?.length ? 'an answer to a question' : '',
        count ? `${count} review note${count === 1 ? '' : 's'}` : '',
      ]
        .filter(Boolean)
        .join(' and ');
      findings.push({
        ruleId: rule.record.id,
        tier: rule.record.tier,
        layer: rule.layer,
        detector: id,
        location: { file: item.file, line: 1, column: 1 },
        observed: item.file,
        message: `has ${holds} not yet written ${count ? 'as feedback records' : 'down as a decision'}`,
      });
    }
  }
  const person = new Set<string>();
  for (const item of design.read.filter((entry) => entry.format === 'feedback')) {
    const text = await files.read(item.file);
    const parsed = parseFrontMatter(text, '');
    if ('problem' in parsed) continue;
    const note = FeedbackNote.parse(parsed.data);
    if (note.status === 'accepted') continue;
    const active = planned.filter(
      (entry) =>
        ['feedback-target', 'feedback-scope'].includes(entry.id) &&
        entry.formats.includes('feedback'),
    );
    if (!('artifact' in note.target)) {
      for (const entry of active) person.add(entry.rule.record.id);
      continue;
    }
    const { artifact } = note.target;
    const targets =
      note.target.elements ?? (note.target.element === undefined ? [] : [note.target.element]);
    const page = `design/work/${artifact}/index.html`;
    const location = await files.locate(page);
    const exists = 'kind' in location && location.kind === 'file';
    const current = exists ? await files.read(page) : undefined;
    const marks = current === undefined ? [] : artifactMarks(current);
    const missing = targets.filter(
      (target) => !marks.some((mark) => mark.name === 'data-swash-id' && mark.value === target),
    );
    for (const { rule, id } of active) {
      ran.add(rule.record.id);
      if (id === 'feedback-target' && missing.length) {
        for (const element of exists ? missing : targets.slice(0, 1)) {
          const lines = text.split(/\r?\n/);
          const line = lines.findIndex((value) => /^\s*target\s*:/.test(value));
          findings.push({
            ruleId: rule.record.id,
            tier: rule.record.tier,
            layer: rule.layer,
            detector: id,
            location: {
              file: item.file,
              line: line + 1,
              column: (lines[line]?.search(/\S/) ?? 0) + 1,
            },
            observed: `${artifact} / ${element}`,
            message: `target ${artifact} / ${element} is missing: the ${exists ? 'element' : 'artifact'} is gone`,
          });
        }
      }
      if (
        id === 'feedback-scope' &&
        note.status === 'changed' &&
        note.outsideTarget === undefined &&
        current !== undefined &&
        missing.length === 0
      ) {
        const before = await files.read(item.file.replace(/\.md$/, '.before.html'));
        const difference = compareFeedbackPages(before, current, targets);
        if (difference)
          findings.push({
            ruleId: rule.record.id,
            tier: rule.record.tier,
            layer: rule.layer,
            detector: id,
            location: { file: page, ...difference },
            observed: targets.join(', '),
            message: `the change for ${note.id} reaches outside ${targets.join(', ')}`,
          });
      }
    }
  }

  for (const { rule, id } of planned.filter((entry) => entry.id === 'variation-scope')) {
    for (const item of design.read.filter((entry) => entry.format === 'artifact-manifest')) {
      const result = await checkVariation(files, item.file, config);
      if (!result) continue;
      ran.add(rule.record.id);
      if ('skipped' in result) {
        coverage.skipped.push({ file: item.file, reason: result.skipped });
        continue;
      }
      if (!result.finding) continue;
      const { line, column, observed, message } = result.finding;
      findings.push({
        ruleId: rule.record.id,
        tier: rule.record.tier,
        layer: rule.layer,
        detector: id,
        location: { file: result.read, line, column },
        observed,
        message,
      });
    }
  }

  // A logo is the one design file that is a picture someone else's machine will draw.
  for (const { rule } of planned.filter((entry) => entry.id === 'svg-live-text')) {
    for (const file of await logoFiles(files, listed)) {
      ran.add(rule.record.id);
      coverage.skipped = coverage.skipped.filter((item) => item.file !== file);
      coverage.read.push({ file, format: 'svg' });
      findings.push(...svgLiveText(await files.read(file), file, rule));
    }
  }

  for (const { rule, id } of planned) {
    const judge = { 'film-words-held': filmWords, 'film-length-stated': filmLength }[id];
    if (!judge) continue;
    for (const { file } of listed.filter(
      (item) => VIDEO_PLAN.test(item.file) && !item.unreadable,
    )) {
      ran.add(rule.record.id);
      findings.push(...judge(await files.read(file), file, rule));
    }
  }

  for (const { rule } of planned.filter((entry) => entry.id === 'html-share-tags')) {
    const named = input.rules?.includes(rule.record.id) ?? false;
    const { pages, unreachable } = await sharedPages(files, listed, named ? input.pages : []);
    coverage.skipped.push(...unreachable);
    // An email, a report or a sketch owes nobody a link picture: unless the rule is asked for by name, a page is
    // judged only once it carries a sharing tag.
    const judged = named ? pages : pages.filter((page) => page.tags.size);
    if (!named && !judged.length) continue;
    ran.add(rule.record.id);
    findings.push(...shareTags(judged, rule));
  }

  // A component mockup is the one design file read as code: nobody has kept it yet, so it must hold to the system.
  const mockups = new Set<string>();
  for (const { file, unreadable } of listed) {
    if (
      /^design\/components\/[^/]+\.html$/.test(file) &&
      !unreadable &&
      isMockup(await files.read(file))
    )
      mockups.add(file);
  }
  coverage.skipped = coverage.skipped.filter((item) => !mockups.has(item.file));

  for (const { file, unreadable } of listed.filter(
    (l) => !isDesignFile(l.file) || mockups.has(l.file),
  )) {
    if (unreadable !== undefined) {
      coverage.skipped.push({ file, reason: unreadable });
      continue;
    }
    const format = formatOf(file);
    const parse = format === undefined ? undefined : PARSERS.get(format);
    if (format === undefined || parse === undefined || !formats.has(format)) {
      coverage.skipped.push({ file, reason: 'no detector for this format yet' });
      continue;
    }
    let root;
    try {
      root = parse(await files.read(file), file);
    } catch (error) {
      coverage.skipped.push({ file, reason: `could not parse: ${(error as Error).message}` });
      continue;
    }
    coverage.read.push({ file, format });
    for (const { rule, detector, id } of planned.filter((p) => p.formats.includes(format))) {
      if (detector && root.root) findings.push(...detector.run(root.root, file, rule));
      else if (['html-eyebrow', 'html-number-label', 'css-gradient-text'].includes(id))
        findings.push(...staticTells(root.text, file, format, rule, id));
      else if (id === 'css-motion-unguarded')
        findings.push(...cssMotionUnguarded(root, file, rule));
      else if (id === 'expression-value-outside')
        findings.push(...expressionValues(root, file, rule, tokens, config, tokenFiles));
      else if (id === 'token-variable')
        findings.push(...variableDrift(root, file, rule, tokens, config, tokenFiles));
      else if (id === 'component-no-entry' && entryFiles.length) {
        for (const component of componentExports(await files.read(file), file)) {
          if (!namedComponents.has(`${file}:${component.name}`))
            findings.push({
              ruleId: rule.record.id,
              tier: rule.record.tier,
              layer: rule.layer,
              detector: id,
              location: { file, line: component.line, column: component.column },
              observed: component.name,
              message:
                'has no entry in design/components/; document it, or run the sync tool to propose one',
            });
        }
      } else if (OFF_PARAMS.has(id))
        findings.push(
          ...runOffSystem(
            root,
            file,
            rule,
            id,
            tokens,
            config,
            themeNames.map((name, i) => ({ name, tokens: themeTokens[i] ?? [] })),
          ),
        );
      ran.add(rule.record.id);
    }
  }

  const previews = new Set<string>();
  for (const { file, unreadable } of listed)
    if (
      /^design\/work\/.*\.html$/i.test(file) &&
      !unreadable &&
      isPreview(file, await files.read(file))
    )
      previews.add(file);
  coverage.skipped = [
    ...coverage.skipped.filter((item) => !previews.has(item.file)),
    ...[...previews].map((file) => ({ file, reason: 'shows a finished design in place' })),
  ];

  coverage.read.sort((a, b) => compareText(a.file, b.file));
  coverage.skipped.sort((a, b) => compareText(a.file, b.file));
  coverage.rulesRun = [...ran].sort(compareText);
  coverage.needsRender = idsWhere(inScope, (r) =>
    r.record.detectors.some((d) => d.kind === 'rendered'),
  );
  coverage.needsPerson = [
    ...new Set([...idsWhere(inScope, (r) => r.record.tier === 'judgment'), ...person]),
  ].sort(compareText);
  const reported = findings.map((finding) => askForSource(finding, reasons)).sort(compareFindings);
  let plan: ScriptedPlan | undefined;
  let hasSliders = false;
  let hasFilms = false;
  if (
    coverage.needsRender.length &&
    (input.pages?.length || listed.some((item) => /\.html?$/i.test(item.file)))
  ) {
    const sliders = await sliderPlan(files, config, input.pages ?? [], resolved);
    const made = await renderPlan(
      files,
      listed.filter(
        ({ file }) =>
          !previews.has(file) &&
          (input.paths !== undefined || (file !== BOARD_FILE && !TUNE_FILE.test(file))),
      ),
      input.pages ?? [],
      inScope,
      media,
      script,
      config.media,
      config.pages,
      themeNames.length ? [config.theme ?? 'light', ...themeNames] : [],
      sliders,
    );
    hasFilms = Object.keys(made?.films ?? {}).length > 0;
    hasSliders = !!made?.pages.some(({ page }) => page in sliders.pages);
    // The answer carries the script as a file: inline, it outgrew a tool result.
    if (made) plan = { ...made, scriptFile: await saveScript(made.script) };
  }
  return {
    verdict: {
      result: decideResult(reported, coverage),
      findings: reported,
      coverage,
      ...(plan ? { renderPlan: withoutScript(plan) } : {}),
    },
    rules: inScope,
    reasons,
    hasSliders,
    hasFilms,
    ...(plan ? { plan } : {}),
  };
}

/** What a level of a slider may not break, of the rules the project has on. */
const LEVEL_RULES = ['text-contrast-minimum', 'content-fits', 'touch-target-minimum'];

/** The sliders of the listed pages, whichever files were asked about: a page is judged with the sliders it has. */
async function sliderPlan(
  files: ProjectFiles,
  config: SwashJson,
  urls: readonly string[],
  rules: readonly Rule[],
): Promise<SliderPlan> {
  const pages: SliderPlan['pages'] = {};
  for (const page of config.pages ?? []) {
    const file = controlsFile(page.id);
    if (!('kind' in (await files.locate(file)))) continue;
    let sliders;
    try {
      sliders = PageControls.parse(JSON.parse(await files.read(file)));
    } catch {
      throw new DesignError(`${file} can't be used; check the design folder to see why.`);
    }
    const address = (url: string) => new URL(url).href;
    const { url, file: saved = '' } = page;
    // An address is listed and asked for by hand, so one may end in a slash that the other leaves out.
    const shown = url
      ? urls.find((asked) => address(asked) === address(url))
      : posix.normalize(saved);
    if (shown !== undefined) pages[shown] = sliders;
  }
  const params = rules.find(({ record }) => record.id === 'slider-level-holds')?.record.params;
  return {
    pages,
    rules: {
      ...Object.fromEntries(
        rules
          .filter(({ record, off }) => LEVEL_RULES.includes(record.id) && off === undefined)
          .map(({ record: { id, params, detectors } }) => [id, { params, detectors }]),
      ),
      'text-overlap': {
        params: params ?? {},
        detectors: [{ id: 'rendered-text-overlap', kind: 'rendered' }],
      },
    },
  };
}

const VIDEO_PLAN = /^design\/work\/[^/]+\/plan\.json$/;

function withoutScript({ script: _, films: _films, ...plan }: ScriptedPlan) {
  return plan;
}

function selectRules(requested: readonly string[] | undefined, rules: readonly Rule[]): Rule[] {
  if (requested === undefined) {
    return [...rules];
  }
  return requested.map((id) => {
    const rule = rules.find((r) => r.record.id === id);
    if (!rule) {
      const known = rules.map((r) => r.record.id).join(', ');
      throw new DesignError(`There is no rule with the id "${id}". Known rules: ${known}.`);
    }
    return rule;
  });
}

function planDetectors(rules: readonly Rule[]): Planned[] {
  return rules.flatMap((rule) =>
    rule.record.detectors
      .filter((d) => d.kind === 'static' && d.id !== 'stale-generated-file')
      .map((d) => {
        const detector = STATIC_DETECTORS.get(d.id);
        if (
          !detector &&
          !OFF_PARAMS.has(d.id) &&
          ![
            'css-motion-unguarded',
            'html-eyebrow',
            'html-number-label',
            'css-gradient-text',
            'artifact-marks',
            'feedback-inbox',
            'feedback-target',
            'feedback-scope',
            'variation-scope',
            'expression-value-outside',
            'token-variable',
            'token-colour-range',
            'component-code',
            'component-no-entry',
            'svg-live-text',
            'film-words-held',
            'film-length-stated',
            'html-share-tags',
          ].includes(d.id)
        ) {
          throw new DesignError(
            `The rule "${rule.record.id}" names the static detector "${d.id}", which Swash does not have.`,
          );
        }
        return { rule, detector, id: d.id, formats: d.formats };
      }),
  );
}

function idsWhere(rules: readonly Rule[], test: (rule: Rule) => boolean): string[] {
  return rules
    .filter(test)
    .map((r) => r.record.id)
    .sort(compareText);
}

export function compareFindings(a: Finding, b: Finding): number {
  const x = a.location;
  const y = b.location;
  const pathOrder = compareText('file' in x ? x.file : x.page, 'file' in y ? y.file : y.page);
  if (pathOrder) return pathOrder;
  if ('file' in x && 'file' in y)
    return x.line - y.line || x.column - y.column || compareText(a.ruleId, b.ruleId);
  if ('page' in x && 'page' in y)
    return compareText(x.selector, y.selector) || compareText(a.ruleId, b.ruleId);
  return 'file' in x ? -1 : 1;
}
