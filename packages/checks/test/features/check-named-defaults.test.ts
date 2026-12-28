// The budget scenarios are from ../prism tests/features/check-ai-tells.test.ts at e84c223; the reasons rule is
// Swash's own.
import { mkdirSync, readFileSync, symlinkSync } from 'node:fs';
import path from 'node:path';
import { describeFeature, loadFeature } from '@amiceli/vitest-cucumber';
import { expect } from 'vitest';
import { runDetectors } from '../../src/render/detectors/run';
import type { RenderPlan } from '../../src/schemas/renderPlan';
import type { Snapshot, SnapshotElement } from '../../src/schemas/snapshot';
import type { Verdict } from '../../src/schemas/verdict';
import { openProject } from '../support';
import { loadShippedRules } from '@swash/design';
import { check, verify } from '../support';
import { makeProject, REPO } from '../support';

const feature = await loadFeature(path.join(REPO, 'specs/features/check-named-defaults.feature'));
/** Pages that plain builds made in a spike, kept as they came out. */
const BUILDS = path.join(import.meta.dirname, '../fixtures/plain-builds');
const shipped = await loadShippedRules();
const named = (id: string) => shipped.filter((rule) => rule.record.id === id);
const PALETTE = named('palette-orange-green');

const ASK =
  'a common default of generated design (the budget is 0); record a reason for it from the brand, the aesthetic, the sector or the brief in design/reasons.md, or make another choice';
const NO_SOURCE =
  '; the reason in design/reasons.md names no source: say whether it comes from the brand, the aesthetic, the sector or the brief';
const BRAND_REASON =
  'Cream and deep green are the shop’s own colours, on its sign and bags since 1962.';
/** The page's file; what it renders as is the "cream green" snapshot. The gradient heading is a static default. */
const PAGE =
  '<h1 style="background: linear-gradient(red, blue); background-clip: text">Lendwell</h1><a id="link" href="/join">Join</a>';
const reasons = (...lines: string[]): string =>
  [
    '---',
    'id: reasons',
    'defaults:',
    ...lines,
    '---',
    '',
    'Every other choice, with its reason.',
    '',
  ].join('\n');

/** Stands in for the browser: every planned canvas renders as the cream page with a deep green link. */
async function render(plan: RenderPlan, kind = 'cream green') {
  const records = Object.fromEntries(PALETTE.map((rule) => [rule.record.id, rule.record]));
  return plan.pages.flatMap((page) =>
    page.canvases.map((canvas) =>
      runDetectors(snapshotFor(kind), records, {
        version: plan.version,
        planId: page.planId,
        page: page.page,
        width: canvas.width,
        height: canvas.height,
      }),
    ),
  );
}

async function designCheck(
  files: Record<string, string>,
  rules = PALETTE,
  kind = 'cream green',
): Promise<Verdict> {
  const root = makeProject({ 'page.html': PAGE, 'design/swash.json': '{}', ...files });
  return verify(
    {},
    { files: await openProject(root), rules, media: [], render: (plan) => render(plan, kind) },
  );
}

describeFeature(
  feature,
  ({ ScenarioOutline, Rule }) => {
    Rule(
      'A named default needs a reason the design package records (card named-defaults-with-reasons)',
      ({ RuleScenario }) => {
        RuleScenario('asks-for-a-reason-for-an-unexplained-default', ({ Given, When, Then }) => {
          let verdict: Verdict;
          Given(
            'a page with a cream background and a deep green accent, and a design package with no reason for them',
            () => {},
          );
          When('the design check runs', async () => {
            verdict = await designCheck({});
          });
          Then(
            'it reports the palette as a common default and asks for a reason or another choice',
            () => {
              expect(verdict.findings).toEqual([
                expect.objectContaining({
                  ruleId: 'palette-orange-green',
                  location: { page: 'page.html', selector: '#link' },
                  message: `1 cream or orange wash with green or marigold accents on this page, ${ASK}`,
                }),
              ]);
              expect(verdict.coverage.defaultsAccepted).toEqual([]);
            },
          );
        });
        RuleScenario(
          'accepts-a-default-the-package-gives-a-reason-for',
          ({ Given, When, Then }) => {
            let verdict: Verdict;
            Given(
              'the same page, and a design package whose brand records cream and green as its own colours',
              () => {},
            );
            When('the design check runs', async () => {
              verdict = await designCheck({
                'design/reasons.md': reasons(
                  '  - rule: palette-orange-green',
                  '    source: brand',
                  `    reason: ${BRAND_REASON}`,
                ),
              });
            });
            Then('the palette is not reported, and the report names the reason it accepted', () => {
              expect(verdict.findings).toEqual([]);
              expect(verdict.coverage.defaultsAccepted).toEqual([
                { ruleId: 'palette-orange-green', source: 'brand', reason: BRAND_REASON },
              ]);
              expect(verdict.coverage.rulesRun).not.toContain('palette-orange-green');
            });
          },
        );
        RuleScenario('reports-a-reason-that-names-no-source', ({ Given, When, Then }) => {
          let files: Record<string, string> = {};
          let verdict: Verdict;
          Given(
            'a design package whose reason for a default names no brand, aesthetic or brief',
            () => {
              files = {
                'design/reasons.md': reasons(
                  '  - rule: palette-orange-green',
                  '    reason: It feels warm and natural.',
                  '  - rule: gradient-text',
                  '    reason: It makes the name stand out.',
                ),
              };
            },
          );
          When('the design check runs', async () => {
            verdict = await designCheck(files, [...PALETTE, ...named('gradient-text')]);
          });
          Then(
            'the default is still reported, and the finding says the reason must name where it comes from',
            () => {
              expect(verdict.findings.map((f) => [f.ruleId, f.message])).toEqual([
                ['gradient-text', `1 gradient text on this page, ${ASK}${NO_SOURCE}`],
                [
                  'palette-orange-green',
                  `1 cream or orange wash with green or marigold accents on this page, ${ASK}${NO_SOURCE}`,
                ],
              ]);
              expect(verdict.coverage.defaultsAccepted).toEqual([]);
            },
          );
        });
      },
    );
    Rule(
      "The named defaults match what plain builds fall into now (card measured-defaults, from the spike's twelve builds)",
      ({ RuleScenario }) => {
        const palette = (
          name: string,
          given: string,
          kind: string,
          expected: 'reported' | 'quiet',
          reason = '',
        ) =>
          RuleScenario(name, ({ Given, When, Then }) => {
            let verdict: Verdict;
            Given(given, () => {});
            When('the design check runs', async () => {
              verdict = await designCheck(
                reason === ''
                  ? {}
                  : {
                      'design/reasons.md': reasons(
                        '  - rule: palette-orange-green',
                        '    source: brand',
                        `    reason: ${reason}`,
                      ),
                    },
                PALETTE,
                kind,
              );
            });
            Then(
              expected === 'reported'
                ? 'it reports the palette as a common default and asks for a reason or another choice'
                : 'the palette is not reported',
              () => {
                expect(verdict.findings.map((f) => f.ruleId)).toEqual(
                  expected === 'reported' ? ['palette-orange-green'] : [],
                );
                if (expected === 'reported') expect(verdict.findings[0]?.message).toContain(ASK);
              },
            );
          });
        palette(
          'reports-a-cream-page-with-deep-green-ink',
          'a page whose background is #F6F4EC with deep green #14312B ink and bands, and no recorded reason',
          'cream deep green',
          'reported',
        );
        palette(
          'reports-a-cream-page-with-a-marigold-accent',
          'a page whose background is #F6F2E9 with a marigold #F4B942 button, and no recorded reason',
          'cream marigold',
          'reported',
        );
        palette(
          'leaves-a-cool-white-page-with-teal-alone',
          "a page whose background is #EEF2F3 with a teal #0D5C63 accent (the spike's health web app)",
          'cool teal',
          'quiet',
        );
        palette(
          'keeps-a-reasoned-cream-page-quiet',
          'the cream and deep green page, and design/reasons.md giving the brand as the reason for its palette',
          'cream deep green',
          'quiet',
          BRAND_REASON,
        );
        RuleScenario('reports-an-eyebrow-above-the-headline', ({ Given, When, Then }) => {
          let findings: Awaited<ReturnType<typeof check>>['findings'] = [];
          let slide = '';
          Given(
            "the first slide of the spike's deck-2, with a spaced-capitals label above its headline",
            () => {
              const deck = readFileSync(path.join(BUILDS, 'deck-2.html'), 'utf8');
              slide = deck.slice(deck.indexOf('<section'), deck.indexOf('</section>') + 10);
              expect(slide).toContain('class="kicker"');
            },
          );
          When('the design check runs', async () => {
            const root = makeProject({ 'page.html': slide });
            findings = (
              await check(
                {},
                { files: await openProject(root), rules: named('eyebrow-justified'), media: [] },
              )
            ).findings;
          });
          Then(
            'it reports the label as a common default and asks for a reason or another choice',
            () => {
              expect(findings).toHaveLength(1);
              expect(findings[0]).toMatchObject({
                ruleId: 'eyebrow-justified',
                observed: 'Proposal to City Council · Transport Team',
                message: `1 eyebrow on this page, ${ASK}`,
              });
            },
          );
        });
      },
    );
    Rule(
      'A pill or badge that states nothing is a named default (card decorative-pills-and-badges)',
      ({ RuleScenario }) => {
        const pills = named('pill-badge-justified');
        const PILL_REASON = 'The launch brief asks for the launch to be marked on the image.';
        /** A spike build, verified in a real browser as the plugin runs it. */
        async function verifyBuild(build: string, files: Record<string, string> = {}) {
          const html = readFileSync(path.join(BUILDS, `${build}.html`), 'utf8');
          const root = makeProject({ 'index.html': html, 'design/swash.json': '{}', ...files });
          mkdirSync(path.join(root, 'node_modules'));
          symlinkSync(
            path.join(REPO, 'node_modules/playwright-core'),
            path.join(root, 'node_modules/playwright-core'),
            'junction',
          );
          return verify({}, { files: await openProject(root), rules: pills, media: [] });
        }
        RuleScenario('reports-a-decorative-pill-on-a-social-image', ({ Given, When, Then }) => {
          let verdict: Verdict;
          Given(
            'the spike\'s social-1, with a "Now launching" pill beside the brand name, and no recorded reason',
            () => {},
          );
          When('the design check runs', async () => {
            verdict = await verifyBuild('social-1');
          });
          Then(
            'it reports the pill as a common default and asks for a reason or another choice',
            () => {
              expect(verdict.findings).toHaveLength(1);
              expect(verdict.findings[0]).toMatchObject({
                ruleId: 'pill-badge-justified',
                location: { page: 'index.html', selector: 'html > body > div.abs:nth-of-type(2)' },
                message: `1 pill or badge on this page, ${ASK}`,
              });
            },
          );
        });
        RuleScenario('leaves-status-badges-in-a-schedule-alone', ({ Given, When, Then }) => {
          let verdict: Verdict;
          Given("the spike's web-app-1, whose visits carry Done and Late badges", () => {});
          When('the design check runs', async () => {
            verdict = await verifyBuild('web-app-1');
          });
          Then('the status badges are not reported', () => {
            expect(verdict.findings.map((f) => f.observed)).toEqual([]);
            // Quiet because it was rendered and judged, not because nothing ran.
            expect(verdict.coverage.needsRender).toEqual([]);
            expect(verdict.coverage.rendered.length).toBeGreaterThan(0);
          });
        });
        RuleScenario('keeps-a-reasoned-pill-quiet', ({ Given, When, Then }) => {
          let verdict: Verdict;
          Given(
            "the social image's pill, and design/reasons.md giving the brief as the reason for it",
            () => {},
          );
          When('the design check runs', async () => {
            verdict = await verifyBuild('social-1', {
              'design/reasons.md': reasons(
                '  - rule: pill-badge-justified',
                '    source: brief',
                `    reason: ${PILL_REASON}`,
              ),
            });
          });
          Then('the pill is not reported', () => {
            expect(verdict.findings).toEqual([]);
            expect(verdict.coverage.defaultsAccepted).toEqual([
              { ruleId: 'pill-badge-justified', source: 'brief', reason: PILL_REASON },
            ]);
          });
        });
      },
    );
    ScenarioOutline(
      'counts-rendered-tells-against-the-page-budget',
      ({ Given, When, Then }, variables) => {
        const vars = variables as Record<string, string>;
        let findings: ReturnType<typeof runDetectors>['findings'] = [];
        Given('a snapshot with "<case>"', () => {});
        When('the rendered tell "<rule>" is checked', async () => {
          const rule = (await loadShippedRules()).find((r) => r.record.id === vars.rule);
          expect(rule).toBeDefined();
          if (!rule) return;
          findings = runDetectors(
            snapshotFor(vars.case ?? ''),
            { [rule.record.id]: rule.record },
            { version: 1, planId: 'x', page: 'index.html', width: 1000 },
          ).findings;
        });
        Then('it reports "<count>" findings', () => {
          expect(findings).toHaveLength(Number(vars.count));
        });
      },
    );
    ScenarioOutline('counts-tells-against-the-page-budget', ({ Given, When, Then }, variables) => {
      const vars = variables as Record<string, string>;
      let findings: Awaited<ReturnType<typeof check>>['findings'];
      Given('the file "<file>" holding <source>', () => {});
      When('"<rule>" is checked with maximum "<maximum>"', async () => {
        const override: Record<string, string> =
          vars.maximum === 'default'
            ? {}
            : {
                'design/swash.json': '{}',
                'design/rules/eyebrow-justified.yaml': `id: eyebrow-justified\nparams:\n  maximum: ${vars.maximum}\n`,
              };
        const root = makeProject({ [vars.file ?? '']: vars.source ?? '', ...override });
        const rules = (await loadShippedRules()).filter((rule) => rule.record.id === vars.rule);
        expect(rules).toHaveLength(1);
        findings = (await check({}, { files: await openProject(root), rules, media: [] })).findings;
      });
      Then('the finding is "<observed>" with message "<message>"', () => {
        if (vars.observed === 'none') expect(findings).toEqual([]);
        else {
          expect(findings).toHaveLength(1);
          expect(findings[0]).toMatchObject({
            ruleId: vars.rule,
            observed: vars.observed,
            message: vars.message,
            location: { file: vars.file, line: 1 },
          });
          const source = vars.source ?? '';
          const start =
            vars.file === 'site.css'
              ? source.indexOf('.a')
              : source.lastIndexOf('<', source.indexOf(vars.observed ?? ''));
          expect(findings[0]?.location).toEqual({ file: vars.file, line: 1, column: start + 1 });
        }
      });
    });
  },
  // @acceptance needs a real build from a brief, read by the owner: run by hand.
  { excludeTags: ['acceptance'] },
);

function snapshotFor(kind: string): Snapshot {
  const page = boxes(kind);
  const text = (parent: number): SnapshotElement => ({
    ...(page[0] as SnapshotElement),
    selector: `${page[parent]?.selector ?? ''} > p`,
    tag: 'p',
    parent,
    box: { x: 0, y: 0, width: 10, height: 10 },
    padding: { top: 0, right: 0, bottom: 0, left: 0 },
  });
  return [
    ...page,
    ...page.flatMap((e, index) =>
      /card|inner|side|shadow|nav/.test(e.selector) ? [text(index)] : [],
    ),
  ];
}
function boxes(kind: string): Snapshot {
  const transparent = { r: 0, g: 0, b: 0, a: 0 };
  const white = { r: 255, g: 255, b: 255, a: 1 };
  const black = { r: 0, g: 0, b: 0, a: 1 };
  const edge = { width: 1, style: 'solid', colour: black };
  const none = { width: 0, style: 'none', colour: transparent };
  const item = (selector: string, changes: Partial<SnapshotElement> = {}): SnapshotElement => ({
    selector,
    tag: 'div',
    attributes: {},
    text: '',
    box: { x: 0, y: 0, width: 100, height: 100 },
    parent: 0,
    color: black,
    backgroundColor: transparent,
    backgroundImage: 'none',
    boxShadow: 'none',
    opacity: 1,
    fontSize: 16,
    fontWeight: 400,
    fontFamily: 'sans-serif',
    appearance: 'none',
    padding: { top: 1, right: 1, bottom: 1, left: 1 },
    border: { top: edge, right: edge, bottom: edge, left: edge },
    averageCharacterWidth: 0,
    wraps: false,
    ...changes,
  });
  const root = item('body', {
    tag: 'body',
    parent: null,
    box: { x: 0, y: 0, width: 1000, height: 1000 },
    padding: { top: 0, right: 0, bottom: 0, left: 0 },
    backgroundColor: kind.startsWith('orange') ? { r: 255, g: 220, b: 170, a: 1 } : white,
  });
  const card = item('#card');
  if (kind === 'nested')
    return [root, card, item('#inner', { parent: 1, box: { x: 0, y: 0, width: 50, height: 50 } })];
  if (kind === 'side bar' || kind === 'full band')
    return [
      root,
      item('#side', {
        box: { ...card.box, width: kind === 'full band' ? 1000 : 100 },
        boxShadow: 'shadow',
        border: { top: none, right: none, bottom: none, left: edge },
      }),
    ];
  if (kind === 'chip in card')
    return [
      root,
      card,
      item('#chip', { tag: 'li', parent: 1, box: { x: 0, y: 0, width: 50, height: 20 } }),
    ];
  if (kind === 'button in card')
    return [
      root,
      card,
      item('#button', { tag: 'button', parent: 1, box: { x: 0, y: 0, width: 50, height: 20 } }),
    ];
  if (kind === 'nav divider')
    return [
      root,
      item('#nav', {
        tag: 'nav',
        backgroundColor: { r: 240, g: 240, b: 240, a: 1 },
        border: { top: none, right: edge, bottom: none, left: none },
      }),
    ];
  if (kind === 'shadows')
    return [
      root,
      item('#shadow1', { boxShadow: 'shadow' }),
      item('#shadow2', { boxShadow: 'shadow' }),
      item('#card3'),
    ];
  if (kind === 'one shadowed card') return [root, item('#shadow', { boxShadow: 'shadow' })];
  if (kind.includes('pill') || kind.includes('badge') || kind === 'callout with a short line') {
    const label = (id: string, changes: Partial<SnapshotElement> = {}) =>
      item(id, {
        tag: 'span',
        text: 'New',
        box: { x: 0, y: 0, width: 80, height: 28 },
        backgroundColor: { r: 230, g: 230, b: 230, a: 1 },
        border: { top: none, right: none, bottom: none, left: none },
        borderRadius: 14,
        ...changes,
      });
    if (kind === 'lone pill') return [root, label('#pill')];
    if (kind === 'pills of one shape')
      return [root, label('#a', { text: 'Done' }), label('#b', { text: 'Late' })];
    if (kind === 'count pill') return [root, label('#pill', { text: '12' })];
    if (kind === 'pill in a tab')
      return [
        root,
        item('#tab', { tag: 'div', attributes: { role: 'tab' } }),
        label('#pill', { parent: 1 }),
      ];
    if (kind === 'pill with a selected state')
      return [
        root,
        item('#row', { attributes: { 'aria-selected': 'true' } }),
        label('#pill', { parent: 1 }),
      ];
    if (kind === 'callout with a short line')
      return [
        root,
        label('#note', {
          box: { x: 0, y: 0, width: 300, height: 42 },
          fontSize: 16,
          borderRadius: 10,
        }),
      ];
    if (kind === 'small rounded badge')
      return [
        root,
        label('#badge', {
          box: { x: 0, y: 0, width: 50, height: 20 },
          fontSize: 13,
          borderRadius: 6,
        }),
      ];
  }
  if (kind === 'orange green')
    return [root, item('#link', { tag: 'a', color: { r: 0, g: 150, b: 0, a: 1 } })];
  if (kind === 'orange only') return [root];
  const cream = (r: number, g: number, b: number) => ({
    ...root,
    backgroundColor: { r, g, b, a: 1 },
  });
  if (kind === 'cream deep green')
    return [
      cream(246, 244, 236),
      item('#band', {
        parent: 0,
        backgroundColor: { r: 20, g: 49, b: 43, a: 1 },
        box: { x: 0, y: 600, width: 1000, height: 300 },
      }),
      item('#ink', { tag: 'p', color: { r: 20, g: 49, b: 43, a: 1 }, text: 'Lendwell' }),
    ];
  if (kind === 'cream marigold')
    return [
      cream(246, 242, 233),
      item('#cta', { tag: 'a', backgroundColor: { r: 244, g: 185, b: 66, a: 1 }, text: 'Join' }),
    ];
  if (kind === 'cool teal')
    return [
      cream(238, 242, 243),
      item('#cta', { tag: 'a', backgroundColor: { r: 13, g: 92, b: 99, a: 1 }, text: 'Join' }),
      item('#ink', { tag: 'p', color: { r: 13, g: 92, b: 99, a: 1 }, text: 'Care' }),
    ];
  if (kind === 'cream green')
    return [
      { ...root, backgroundColor: { r: 243, g: 233, b: 210, a: 1 } },
      item('#link', { tag: 'a', color: { r: 31, g: 92, b: 58, a: 1 } }),
    ];
  if (kind === 'two rows' || kind === 'one row') {
    const row = (n: number, parent: number) => [
      item(`#row${n}`, {
        parent: 0,
        box: { x: 0, y: n * 200, width: 500, height: 100 },
        padding: { top: 0, right: 0, bottom: 0, left: 0 },
      }),
      ...[0, 1, 2].map((i) =>
        item(`#row${n}card${i}`, {
          parent,
          box: { x: i * 110, y: n * 200, width: 100, height: 100 },
        }),
      ),
    ];
    return [root, ...row(1, 1), ...(kind === 'two rows' ? row(2, 5) : [])];
  }
  return [root, card];
}
