// From ../prism tests/features/render-and-verify.test.ts at e84c223.
import path from 'node:path';
import { readFileSync, writeFileSync } from 'node:fs';
import { describeFeature, loadFeatureFromText } from '@amiceli/vitest-cucumber';
import { expect, test } from 'vitest';
import { shippedCorpus } from '@swash/knowledge';
import { openProject } from '../support';
import { loadShippedRules, openProject as openStore } from '@swash/design';
import { check } from '../support';
import { verify } from '../support';
import type { Evidence } from '../../src/schemas/evidence';
import type { Verdict } from '../../src/schemas/verdict';
import { verify as verifyWith, type Verified } from '../../src/verify/verify';
import { runDetectors } from '../../src/render/detectors/run';
import { textSize } from '../../src/render/detectors/textSize';
import { textContrast } from '../../src/render/detectors/textContrast';
import { nonTextContrast } from '../../src/render/detectors/nonTextContrast';
import { targetSize } from '../../src/render/detectors/targetSize';
import { lineLength } from '../../src/render/detectors/lineLength';
import type { Snapshot, SnapshotElement } from '../../src/schemas/snapshot';
import type { Detection } from '../../src/render/detectors/shared';
import { makeProject, noBrowser, REPO, writeFiles } from '../support';
import { verifyTool } from '../../src';

const featureText = readFileSync(
  path.join(REPO, 'specs/features/render-and-verify.feature'),
  'utf8',
);
const feature = loadFeatureFromText(
  featureText.split('  Rule: The script runs in a real browser')[0] ?? '',
);
const rules = await loadShippedRules();
const knowledge = shippedCorpus();
const media = knowledge
  .filter((entry) => entry.kind === 'medium')
  .map((entry) => ({ id: entry.id, canvases: entry.canvases ?? [] }));

/** A project's own `playwright` standing in for the browser: none starts, or one starts and cannot open a page. */
const standInPlaywright = (launch: string) => ({
  'node_modules/playwright/package.json': '{ "name": "playwright", "main": "index.js" }',
  'node_modules/playwright/index.js': `exports.chromium = { launch: async () => ${launch} };`,
});
const NO_BROWSER = standInPlaywright("{ throw new Error('no executable') }");
const PAGE_DOES_NOT_OPEN = standInPlaywright(`({
  newPage: async () => ({
    goto: async () => { throw new Error('the page did not open'); },
    close: async () => {},
  }),
  close: async () => {},
})`);
/** The verify tool as the local server runs it, with the browser it finds from the project. */
const verifyHere = async (input: object, root: string) => {
  const tool = verifyTool();
  return (await tool.run(tool.input.parse(input), root)) as Verified;
};

type Plan = {
  pages: {
    page: string;
    widths: number[];
    canvases: { width: number; height: number }[];
    planId: string;
    run: string;
  }[];
};
const planOf = (value: unknown): Plan | undefined => (value as { renderPlan?: Plan }).renderPlan;

const white = { r: 255, g: 255, b: 255, a: 1 };
const grey = { r: 145, g: 145, b: 145, a: 1 };
const black = { r: 0, g: 0, b: 0, a: 1 };
function element(selector: string, overrides: Partial<SnapshotElement> = {}): SnapshotElement {
  const border = { width: 0, style: 'none', colour: black };
  return {
    selector,
    tag: 'p',
    attributes: {},
    text: 'Hello',
    box: { x: 0, y: 0, width: 200, height: 30 },
    parent: null,
    color: black,
    backgroundColor: white,
    backgroundImage: 'none',
    boxShadow: 'none',
    opacity: 1,
    fontSize: 16,
    fontWeight: 400,
    fontFamily: 'sans-serif',
    appearance: 'none',
    padding: { top: 0, right: 0, bottom: 0, left: 0 },
    border: { top: border, right: border, bottom: border, left: border },
    averageCharacterWidth: 8,
    wraps: false,
    ...overrides,
  };
}
describeFeature(feature, ({ Rule }) => {
  Rule('check plans a render', ({ RuleScenario }) => {
    let root = '';
    let plan: Plan | undefined;
    let result = '';

    RuleScenario('plans-a-render-for-an-html-page', ({ Given, When, Then, And }) => {
      Given('a project with "index.html" and the shipped rules', () => {
        root = makeProject({ 'index.html': '<p>Hello</p>' });
      });
      When('the project is checked', async () => {
        const verdict = await check({}, { files: await openProject(root), rules, media });
        plan = planOf(verdict);
        result = verdict.result;
      });
      Then('the verdict is "incomplete" with a render plan', () => {
        expect(result).toBe('incomplete');
        expect(plan).toBeDefined();
      });
      And(
        'the plan lists the page "index.html" at the widths 390, 768 and 1440 with a run expression naming it',
        () => {
          expect(plan?.pages).toEqual(
            expect.arrayContaining([
              expect.objectContaining({
                page: 'index.html',
                widths: [390, 768, 1440],
                run: 'window.__swash.run("index.html")',
              }),
            ]),
          );
        },
      );
      And('the plan holds no absolute path', () => {
        expect(plan).toBeDefined();
        expect(JSON.stringify(plan ?? {})).not.toContain(root);
      });
    });

    RuleScenario('plans-a-page-at-the-project-medium-widths', ({ Given, When, Then }) => {
      Given('an app project with "settings.html"', () => {
        root = makeProject({
          'design/swash.json': '{"media":["app"]}',
          'settings.html': '<p>Hello</p>',
        });
      });
      When('the project is checked', async () => {
        plan = planOf(await check({}, { files: await openProject(root), rules, media }));
      });
      Then('the plan lists "settings.html" at 390, 834 and 1280', () => {
        expect(plan?.pages).toEqual(
          expect.arrayContaining([
            expect.objectContaining({
              page: 'settings.html',
              widths: [390, 834, 1280],
              canvases: [
                { width: 390, height: 844 },
                { width: 834, height: 1194 },
                { width: 1280, height: 800 },
              ],
            }),
          ]),
        );
      });
    });

    RuleScenario('plans-an-artifact-at-its-medium-s-widths', ({ Given, When, Then }) => {
      Given('a project with an artifact "design/work/talk" whose medium is "deck"', () => {
        root = makeProject({
          'design/swash.json': '{}',
          'design/work/talk/index.html': '<p>Hello</p>',
          'design/work/talk/manifest.json': JSON.stringify({
            id: 'talk',
            stage: 'layout',
            medium: 'deck',
            canvas: 'slide',
          }),
        });
      });
      When('the project is checked', async () => {
        plan = planOf(await check({}, { files: await openProject(root), rules, media }));
      });
      Then(
        'the plan lists the page "design/work/talk/index.html" at the deck canvases\' widths',
        () => {
          const deck = knowledge.find((entry) => entry.kind === 'medium' && entry.id === 'deck');
          expect(deck).toBeDefined();
          const canvases = deck?.canvases ?? [];
          expect(plan?.pages).toEqual(
            expect.arrayContaining([
              expect.objectContaining({
                page: 'design/work/talk/index.html',
                widths: canvases.map((canvas) => canvas.width).sort((a, b) => a - b),
              }),
            ]),
          );
        },
      );
    });

    RuleScenario('plans-a-local-url-and-refuses-any-other', ({ Given, When, Then }) => {
      let error: unknown;
      Given('a project with the shipped rules', () => {
        root = makeProject();
      });
      When('it is checked with the page "http://localhost:5173/settings"', async () => {
        const input = { paths: undefined, pages: ['http://localhost:5173/settings'] };
        plan = planOf(await check(input, { files: await openProject(root), rules, media }));
      });
      Then('the plan lists that URL as a page', () => {
        expect(plan?.pages).toEqual(
          expect.arrayContaining([
            expect.objectContaining({ page: 'http://localhost:5173/settings' }),
          ]),
        );
      });
      When('it is checked with the page "https://example.com/"', async () => {
        const input = { paths: undefined, pages: ['https://example.com/'] };
        error = await check(input, { files: await openProject(root), rules, media }).catch(
          (caught: unknown) => caught,
        );
      });
      Then('the check fails with an error saying it is not a local address', () => {
        expect(error).toBeInstanceOf(Error);
        expect(String(error)).toContain('not a local address');
      });
    });

    RuleScenario('gives-a-new-plan-id-when-the-page-changes', ({ Given, When, Then }) => {
      let ids: (string | undefined)[] = [];
      Given('a project with "index.html" and the shipped rules', () => {
        root = makeProject({ 'index.html': '<p>Hello</p>' });
      });
      When('the project is checked, "index.html" is changed, and it is checked again', async () => {
        const files = await openProject(root);
        const first = planOf(await check({}, { files, rules, media }));
        writeFileSync(path.join(root, 'index.html'), '<p>Changed</p>');
        const second = planOf(await check({}, { files, rules, media }));
        ids = [first?.pages[0]?.planId, second?.pages[0]?.planId];
      });
      Then("the page's plan id differs between the two plans", () => {
        expect(ids[0]).toBeDefined();
        expect(ids[1]).toBeDefined();
        expect(ids[0]).not.toBe(ids[1]);
      });
    });
    RuleScenario('says-when-no-page-was-rendered', ({ Given, When, Then }) => {
      let root: string;
      let verdict: Verified;
      Given('a check with no HTML files and no pages given', () => {
        // A framework app: its page is a component, served only by its dev server.
        root = makeProject({ 'src/pages/pricing.astro': '<p>Hello</p>' });
      });
      When('verify runs', async () => {
        verdict = await verify({}, { files: await openProject(root), rules, media });
      });
      Then(
        'the result says no page was rendered and how to pass one, and does not report clean',
        async () => {
          expect(verdict).toMatchObject({
            result: 'incomplete',
            notRendered: expect.stringMatching(/^No page was rendered.*dev server.*`pages`/),
          });
          // Only the files asked for are looked at, so an HTML file elsewhere is not denied.
          const elsewhere = makeProject({ 'index.html': '<p>Hello</p>', 'src/site.css': '' });
          const scoped = await verify(
            { paths: ['src'] },
            { files: await openProject(elsewhere), rules, media },
          );
          expect(scoped.notRendered).toMatch(/no HTML file among the files checked/);
          // The grouped answer Claude gets by default says it too.
          const grouped = await verify(
            { detail: 'grouped' },
            { files: await openProject(root), rules, media },
          );
          expect(grouped.notRendered).toMatch(/^No page was rendered/);
          // Nothing to say when the rules asked for need no render.
          const unneeded = await verify(
            { rules: ['off-system-colour'] },
            { files: await openProject(root), rules, media },
          );
          expect(unneeded).not.toHaveProperty('notRendered');
        },
      );
    });
  });
  Rule('The rendered detectors judge a snapshot', ({ RuleScenario }) => {
    let snapshot: Snapshot = [];
    let output: Detection;
    RuleScenario('finds-text-below-the-minimum-size', ({ Given, When, Then }) => {
      Given('a snapshot with a paragraph at 11px and a "sup" at 9px', () => {
        snapshot = [element('#p', { fontSize: 11 }), element('#sup', { tag: 'sup', fontSize: 9 })];
      });
      When('the detectors run', () => {
        output = textSize(snapshot, { minimumRem: 0.75 });
      });
      Then(
        'there is one "text-size-relative" finding, on the paragraph, observing "11px (0.6875rem)"',
        () => {
          expect(output.findings).toMatchObject([{ selector: '#p', observed: '11px (0.6875rem)' }]);
          const evidence = runDetectors(
            snapshot,
            {
              'text-size-relative': {
                params: { minimumRem: 0.75 },
                detectors: [{ id: 'computed-font-size', kind: 'rendered' }],
              },
            },
            { version: 1, planId: 'id', page: 'index.html', width: 390 },
          );
          expect(evidence.findings.some((finding) => finding.ruleId === 'text-size-relative')).toBe(
            true,
          );
        },
      );
    });
    RuleScenario(
      'finds-low-contrast-text-and-judges-large-text-by-the-lower-minimum',
      ({ Given, When, Then }) => {
        Given(
          'a snapshot with grey body text at a ratio of about 3.5 and a large bold heading in the same grey',
          () => {
            snapshot = [
              element('#body', { color: grey }),
              element('#heading', { color: grey, fontSize: 20, fontWeight: 700 }),
            ];
          },
        );
        When('the detectors run', () => {
          output = textContrast(snapshot, {
            normalRatio: 4.5,
            largeRatio: 3,
            largeTextPx: 24,
            largeBoldTextPx: 18.66,
          });
        });
        Then('there is one "text-contrast-minimum" finding, on the body text', () => {
          expect(output.findings).toMatchObject([{ selector: '#body' }]);
        });
      },
    );
    RuleScenario('lists-text-it-cannot-measure-as-unverified', ({ Given, When, Then }) => {
      Given(
        'a snapshot with white text over a background image, grey text inside a translucent panel, and dark text on an opaque card inside a section with a background image',
        () => {
          snapshot = [
            element('#image', { color: white, backgroundImage: 'url(photo)' }),
            element('#panel', { text: '', opacity: 0.5 }),
            element('#child', { color: grey, parent: 1 }),
            element('#section', { text: '', backgroundImage: 'url(photo)' }),
            element('#card', { text: '', parent: 3 }),
            element('#card-text', { parent: 4 }),
          ];
        },
      );
      When('the detectors run', () => {
        output = textContrast(snapshot, {
          normalRatio: 4.5,
          largeRatio: 3,
          largeTextPx: 24,
          largeBoldTextPx: 18.66,
        });
      });
      Then(
        'the first two are listed as unverified for "text-contrast-minimum" with their reasons, and none is a finding',
        () => {
          expect(output.findings).toEqual([]);
          expect(output.unverified).toMatchObject([
            { selector: '#image', reason: 'background is an image or gradient' },
            { selector: '#child', reason: 'element or an ancestor is translucent' },
          ]);
        },
      );
    });
    RuleScenario(
      'finds-a-small-target-but-not-a-link-in-a-sentence-or-a-well-spaced-one',
      ({ Given, When, Then }) => {
        Given(
          'a snapshot with an icon button smaller than the minimum next to another button, a link inside a sentence, and a small button with clear space around it',
          () => {
            snapshot = [
              element('#icon', { tag: 'button', box: { x: 0, y: 0, width: 18, height: 20 } }),
              element('#next', { tag: 'button', box: { x: 19, y: 0, width: 30, height: 30 } }),
              element('#sentence'),
              element('#link', {
                tag: 'a',
                attributes: { href: '/' },
                parent: 2,
                box: { x: 100, y: 0, width: 10, height: 10 },
              }),
              element('#alone', { tag: 'button', box: { x: 200, y: 0, width: 10, height: 10 } }),
            ];
          },
        );
        When('the detectors run', () => {
          output = targetSize(snapshot, { minimumPx: 24 });
        });
        Then('there is one "touch-target-minimum" finding, on the crowded icon button', () => {
          expect(output.findings).toMatchObject([{ selector: '#icon' }]);
        });
      },
    );
    RuleScenario('finds-a-line-longer-than-the-maximum', ({ Given, When, Then }) => {
      Given(
        'a wrapping paragraph wide enough for about 110 characters a line, one for about 65, and a single short line in a wide box',
        () => {
          snapshot = [
            element('#wide', { wraps: true, box: { x: 0, y: 0, width: 880, height: 30 } }),
            element('#normal', { wraps: true, box: { x: 0, y: 0, width: 520, height: 30 } }),
            element('#short', { box: { x: 0, y: 0, width: 1200, height: 30 } }),
          ];
        },
      );
      When('the detectors run', () => {
        output = lineLength(snapshot, { maximumCharacters: 80 });
      });
      Then('there is one "line-length-maximum" finding, on the wide paragraph', () => {
        expect(output.findings).toMatchObject([{ selector: '#wide' }]);
      });
    });
    RuleScenario('finds-a-text-input-whose-edge-cannot-be-seen', ({ Given, When, Then }) => {
      Given(
        'a snapshot with an input bordered in a very light grey on white and one bordered in dark grey',
        () => {
          const make = (colour: typeof white) => ({ width: 1, style: 'solid', colour });
          const edges = (colour: typeof white) => ({
            top: make(colour),
            right: make(colour),
            bottom: make(colour),
            left: make(colour),
          });
          snapshot = [
            element('#light', { tag: 'input', border: edges({ r: 226, g: 226, b: 226, a: 1 }) }),
            element('#dark', { tag: 'input', border: edges(black) }),
          ];
        },
      );
      When('the detectors run', () => {
        output = nonTextContrast(snapshot, { minimumRatio: 3 });
      });
      Then('there is one "non-text-contrast-minimum" finding, on the light input', () => {
        expect(output.findings).toMatchObject([{ selector: '#light' }]);
      });
    });
  });
  Rule('verify joins the evidence with the static check', ({ RuleScenario }) => {
    let root: string;
    let evidence: Evidence[];
    let verdict: Verdict;
    let error: unknown;
    const setup = async () => {
      root = makeProject({ 'index.html': '<p>Hello</p>', 'site.css': 'p { color: black; }' });
      const plan = (await check({}, { files: await openProject(root), rules, media })).renderPlan;
      if (!plan) throw new Error('Expected a render plan.');
      evidence = plan.pages.flatMap((page) =>
        page.widths.map((width) => ({
          version: plan.version,
          page: page.page,
          planId: page.planId,
          width,
          rulesRun: rules
            .filter((r) => r.record.detectors.some((d) => d.kind === 'rendered'))
            .map((r) => r.record.id),
          findings: [],
          unverified: [],
          omitted: [],
        })),
      );
    };
    // A stand-in renders the evidence, as Swash's own browser would.
    const run = async () => {
      const render = () => Promise.resolve(evidence);
      verdict = await verify({}, { files: await openProject(root), rules, media, render });
    };
    RuleScenario(
      'turns-incomplete-into-clean-when-every-page-and-width-is-rendered-clean',
      ({ Given, When, Then, And }) => {
        Given(
          'a project with "index.html" and the shipped rules, and a stylesheet with no findings',
          setup,
        );
        When('it is verified and every planned width renders clean', run);
        Then('the verdict is "clean" with no render plan', () => {
          expect(verdict.result).toBe('clean');
          expect(verdict.renderPlan).toBeUndefined();
        });
        And(
          'coverage lists "index.html" as rendered at 390, 768 and 1440 with nothing missing',
          () => {
            expect(verdict.coverage.rendered).toEqual([
              { page: 'index.html', widths: [390, 768, 1440], missing: [] },
            ]);
          },
        );
      },
    );
    RuleScenario('merges-one-element-s-findings-across-widths', ({ Given, When, Then }) => {
      Given('a project with "index.html" and the shipped rules', setup);
      When(
        'it is verified with evidence where the same paragraph fails "text-contrast-minimum" at 390 and 768',
        async () => {
          for (const item of evidence.filter((e) => e.width !== 1440))
            item.findings.push({
              ruleId: 'text-contrast-minimum',
              detector: 'computed-text-contrast',
              selector: '#p',
              observed: String(item.width),
              message: 'Contrast is low.',
            });
          await run();
        },
      );
      Then('there is one finding for that paragraph with the widths 390 and 768', () => {
        expect(verdict.findings).toMatchObject([
          { location: { page: 'index.html', selector: '#p' }, widths: [390, 768], observed: '390' },
        ]);
      });
    });
    RuleScenario('stays-incomplete-while-a-width-is-missing', ({ Given, When, Then, And }) => {
      Given('a project with "index.html" and the shipped rules', setup);
      When('it is verified with evidence for 390 and 768 only', async () => {
        evidence = evidence.filter((e) => e.width !== 1440);
        await run();
      });
      Then('the verdict is "incomplete" with a render plan', () => {
        expect(verdict.result).toBe('incomplete');
        expect(verdict.renderPlan).toBeDefined();
      });
      And('coverage lists 1440 as missing for "index.html"', () => {
        expect(verdict.coverage.rendered[0]?.missing).toEqual([1440]);
      });
    });
    RuleScenario(
      'stays-incomplete-while-an-element-needs-a-person',
      ({ Given, When, Then, And }) => {
        Given('a project with "index.html" and the shipped rules', setup);
        When(
          'it is verified with evidence for every width that lists one element as unverified for "text-contrast-minimum"',
          async () => {
            for (const item of evidence)
              item.unverified.push({
                ruleId: 'text-contrast-minimum',
                selector: '#p',
                reason: 'image',
              });
            await run();
          },
        );
        Then('the verdict is "incomplete"', () => {
          expect(verdict.result).toBe('incomplete');
        });
        And('coverage lists "text-contrast-minimum" as needing a person', () => {
          expect(verdict.coverage.needsPerson).toContain('text-contrast-minimum');
          expect(verdict.coverage.unverified[0]?.widths).toEqual([390, 768, 1440]);
        });
      },
    );
    RuleScenario('refuses-evidence-from-a-changed-page', ({ Given, When, Then }) => {
      Given('a project with "index.html" and the shipped rules', setup);
      When(
        '"index.html" changes after the plan and the old evidence is passed to verify where no browser can start',
        async () => {
          writeFileSync(path.join(root, 'index.html'), '<p>Changed</p>');
          error = await verify(
            { evidence },
            { files: await openProject(root), rules, media, render: noBrowser },
          ).catch((caught: unknown) => caught);
        },
      );
      Then('verify fails with an error saying the page changed since its render plan', () => {
        expect(String(error)).toContain('changed since its render plan');
      });
    });
    RuleScenario(
      'keeps-at-most-20-findings-per-rule-per-page-and-counts-the-rest',
      ({ Given, When, Then }) => {
        Given('a project with "index.html" and the shipped rules', setup);
        When(
          'it is verified with evidence holding 25 different elements failing "text-size-relative"',
          async () => {
            const first = evidence[0];
            if (!first) throw new Error('Expected evidence.');
            for (let i = 0; i < 25; i++)
              first.findings.push({
                ruleId: 'text-size-relative',
                detector: 'computed-font-size',
                selector: `#p${String(i).padStart(2, '0')}`,
                observed: '11px',
                message: 'Text is small.',
              });
            // Every finding on its own: the cap is counted before grouping (check-results-grouped.feature).
            const render = () => Promise.resolve(evidence);
            verdict = await verify(
              { detail: 'all' },
              { files: await openProject(root), rules, media, render },
            );
          },
        );
        Then('20 findings are kept for that rule and coverage counts 5 omitted', () => {
          expect(verdict.findings.filter((f) => f.ruleId === 'text-size-relative')).toHaveLength(
            20,
          );
          expect(verdict.coverage.omitted).toEqual([
            { page: 'index.html', ruleId: 'text-size-relative', count: 5 },
          ]);
        });
      },
    );
    RuleScenario('evidence-from-elsewhere-is-never-clean', ({ Given, When, Then }) => {
      let answers: Verified[];
      Given('a page and no browser that can start', async () => {
        await setup();
        writeFiles(root, NO_BROWSER);
      });
      When(
        'it is verified with evidence for every planned width that says nothing was found',
        async () => {
          answers = [
            await verifyHere({ evidence }, root),
            await verifyHere({ evidence, detail: 'all' }, root),
          ];
        },
      );
      Then('the result is "incomplete" and says Swash did not render the page', () => {
        for (const answer of answers) {
          expect(answer.result).toBe('incomplete');
          expect(answer.notRendered).toMatch(
            /Swash did not render the page.*Edge or Google Chrome/,
          );
        }
      });
    });
    RuleScenario('keeps-a-failed-render-an-error-despite-evidence', ({ Given, When, Then }) => {
      Given('a page and a browser that starts but cannot open it', async () => {
        await setup();
        writeFiles(root, PAGE_DOES_NOT_OPEN);
      });
      When(
        'it is verified with evidence for every planned width that says nothing was found',
        async () => {
          error = await verifyHere({ evidence }, root).catch((caught: unknown) => caught);
        },
      );
      Then("verify fails with the render's own error", () => {
        expect(String(error)).toContain('the page did not open');
      });
    });
  });
});

test('runs only configured detectors with their resolved rule parameters', () => {
  const evidence = runDetectors(
    [element('#p', { fontSize: 14 })],
    {
      'text-size-relative': {
        params: { minimumRem: 1 },
        detectors: [{ id: 'computed-font-size', kind: 'rendered' }],
      },
    },
    { version: 1, planId: 'id', page: 'index.html', width: 390 },
  );
  expect(evidence.rulesRun).toEqual(['text-size-relative']);
  expect(evidence.findings).toMatchObject([{ ruleId: 'text-size-relative', selector: '#p' }]);
});

test('joins per rule and renders whatever evidence is given', async () => {
  const root = makeProject({ 'index.html': '<p>Hello</p>', 'site.css': 'p { color: black; }' });
  const files = await openProject(root);
  let called = 0;
  const render = (plan: NonNullable<Verdict['renderPlan']>): Promise<Evidence[]> => {
    called++;
    return Promise.resolve(
      plan.pages.flatMap((page) =>
        page.widths.map((width) => ({
          version: plan.version,
          page: page.page,
          planId: page.planId,
          width,
          rulesRun: width === page.widths[0] ? ['text-size-relative'] : [],
          findings: [],
          unverified: [],
          omitted: [],
        })),
      ),
    );
  };
  const partial = await verify({}, { files, rules, media, render });
  expect(called).toBe(1);
  expect(partial.coverage.rendered[0]?.missing).toEqual([]);
  expect(partial.coverage.needsRender).toContain('text-size-relative');
  await verify({ evidence: [] }, { files, rules, media, render });
  expect(called).toBe(2);
});

test('says which rules ran on the rendered pages, and the slider ones only where a page has sliders', async () => {
  const sliders = {
    page: 'home',
    controls: [
      {
        id: 'size',
        says: 'How big the words are',
        levels: ['As it was', 'Big'],
        start: 0,
        changes: [{ part: 'p', set: 'font-size', as: 'size', to: [null, '3rem'] }],
      },
    ],
    combinations: [{ size: 1 }],
  };
  const plain = {
    'index.html': '<p>Hello</p>',
    'design/swash.json': JSON.stringify({
      media: ['web'],
      pages: [{ id: 'home', title: 'Home', file: 'index.html' }],
    }),
  };
  // The rules that ran, when the page was rendered at every width but the ones left out.
  const ran = async (project: Record<string, string>, leftOut = 0) => {
    const files = await openProject(makeProject(project));
    const render = (plan: NonNullable<Verdict['renderPlan']>): Promise<Evidence[]> =>
      Promise.resolve(
        plan.pages.flatMap((page) =>
          page.widths.slice(leftOut).map((width) => ({
            version: plan.version,
            page: page.page,
            planId: page.planId,
            width,
            rulesRun: plan.rules,
            findings: [],
            unverified: [],
            omitted: [],
          })),
        ),
      );
    return (await verify({}, { files, rules, media, render })).coverage.rulesRun;
  };
  const played = await ran({
    ...plain,
    'design/work/home/controls.json': JSON.stringify(sliders),
  });
  expect(played).toEqual(
    expect.arrayContaining([
      'eyebrow-justified',
      'slider-does-something',
      'slider-level-holds',
      'text-contrast-minimum',
    ]),
  );
  expect(played).toEqual([...new Set(played)].sort());
  const still = await ran(plain);
  expect(still).toContain('text-contrast-minimum');
  expect(still.filter((id) => id.startsWith('slider-'))).toEqual([]);
  expect(await ran(plain, 1)).not.toContain('text-contrast-minimum');
});

test('rejects malformed evidence, unknown pages and unplanned widths', async () => {
  const root = makeProject({ 'index.html': '<p>Hello</p>' });
  const files = await openProject(root);
  const plan = (await check({}, { files, rules, media })).renderPlan;
  if (!plan || !plan.pages[0]) throw new Error('Expected a render plan.');
  const page = plan.pages[0];
  const item: Evidence = {
    version: plan.version,
    page: page.page,
    planId: page.planId,
    width: page.widths[0] ?? 0,
    rulesRun: [],
    findings: [],
    omitted: [],
    unverified: [],
  };
  await expect(
    verify(
      { evidence: [{ ...item, width: 'bad' } as unknown as Evidence] },
      { files, rules, media, render: noBrowser },
    ),
  ).rejects.toThrow('width');
  await expect(
    verify(
      { evidence: [{ ...item, page: 'other.html' }] },
      { files, rules, media, render: noBrowser },
    ),
  ).rejects.toThrow('not in the render plan');
  await expect(
    verify({ evidence: [{ ...item, width: 999 }] }, { files, rules, media, render: noBrowser }),
  ).rejects.toThrow('not a planned width');
});

test('uses the resolved project rule layer for rendered findings', async () => {
  const root = makeProject({
    'index.html': '<p>Hello</p>',
    'design/swash.json': '{}',
    'design/rules/text-size-relative.yaml': 'id: text-size-relative\nparams:\n  minimumRem: 1\n',
  });
  const files = await openProject(root);
  const plan = (await check({ rules: ['text-size-relative'] }, { files, rules, media })).renderPlan;
  if (!plan || !plan.pages[0]) throw new Error('Expected a render plan.');
  const page = plan.pages[0];
  const evidence: Evidence[] = page.widths.map((width) => ({
    version: plan.version,
    page: page.page,
    planId: page.planId,
    width,
    rulesRun: ['text-size-relative'],
    findings: [
      {
        ruleId: 'text-size-relative',
        detector: 'computed-font-size',
        selector: '#p',
        observed: '14px',
        message: 'Text is small.',
      },
    ],
    omitted: [],
    unverified: [],
  }));
  const verdict = await verify(
    { rules: ['text-size-relative'], evidence },
    { files, rules, media, render: noBrowser },
  );
  expect(verdict.findings).toMatchObject([
    { layer: 'project', tier: 'floor', widths: page.widths },
  ]);
});

test('with no browser and no evidence, or an empty list, verify fails saying to install one', async () => {
  const root = makeProject({ 'index.html': '<p>Hello</p>', ...NO_BROWSER });
  for (const input of [{}, { evidence: [] }])
    await expect(verifyHere(input, root)).rejects.toThrow('No browser could be started');
});

test('with no renderer or no browser, evidence is from elsewhere: its findings count and the answer says so', async () => {
  const root = makeProject({ 'index.html': '<p>Hello</p>' });
  const plan = (await check({}, { files: await openProject(root), rules, media })).renderPlan;
  const page = plan?.pages[0];
  if (!plan || !page) throw new Error('Expected a render plan.');
  const evidence: Evidence[] = page.widths.map((width) => ({
    version: plan.version,
    page: page.page,
    planId: page.planId,
    width,
    rulesRun: plan.rules,
    findings: [],
    omitted: [],
    unverified: [],
  }));
  const noRenderer = async () =>
    verifyWith(
      { evidence },
      { files: await openStore(root), rules, media, script: '', knowledge: () => knowledge },
    );
  const nothing = await noRenderer();
  expect(nothing.result).toBe('incomplete');
  expect(nothing.notRendered).toMatch(/Swash did not render the page/);
  evidence[0]?.findings.push({
    ruleId: 'text-size-relative',
    detector: 'computed-font-size',
    selector: '#p',
    observed: '11px',
    message: 'Text is small.',
  });
  writeFiles(root, NO_BROWSER);
  for (const found of [await noRenderer(), await verifyHere({ evidence }, root)]) {
    expect(found.result).toBe('findings');
    expect(found.notRendered).toMatch(/Swash did not render the page/);
  }
});
