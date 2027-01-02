// From ../prism tests/slow/render-and-verify.test.ts at e84c223: the rule of render-and-verify.feature that
// needs a real browser. The browser is the one Playwright ships if it was downloaded, else an installed Edge or
// Chrome, as tools/test/features/check-a-design.test.ts finds it.
import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, symlinkSync } from 'node:fs';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import path from 'node:path';
import { describeFeature, loadFeatureFromText } from '@amiceli/vitest-cucumber';
import { build } from 'esbuild';
import { chromium, type Browser } from 'playwright-core';
import { afterAll, beforeAll, expect, test } from 'vitest';
import { loadShippedRules } from '@swash/design';
import { shippedCorpus } from '@swash/knowledge';
import type { Verdict } from '../../src/schemas/verdict';
import { designCheckScript } from '../../../../tools/test/design-check-script';
import { check, makeProject, openProject, REPO, verify } from '../support';

const text = readFileSync(path.join(REPO, 'specs/features/render-and-verify.feature'), 'utf8');
const feature = loadFeatureFromText(
  `Feature: Render and verify\n  Rule: The script runs in a real browser${text.split('  Rule: The script runs in a real browser')[1]}`,
);
const rules = await loadShippedRules();
const media = shippedCorpus()
  .filter((entry) => entry.kind === 'medium')
  .map((entry) => ({ id: entry.id, canvases: entry.canvases ?? [] }));
const BUNDLE = path.join(REPO, 'plugin/dist/swash-local.js');
const html =
  '<style>p { color: #aaa } button { width: 18px; height: 20px; padding: 0 } </style><p>Faint text</p><button>A</button><button>B</button>';

const svg = (inside: string) =>
  `<body style="margin:0"><svg xmlns="http://www.w3.org/2000/svg" width="400" height="120">${inside}</svg></body>`;
const GRADIENT =
  '<defs><linearGradient id="g"><stop stop-color="#000"/><stop offset="1" stop-color="#fff"/></linearGradient></defs>';

interface Contrast {
  findings: string[];
  unverified: string[][];
}
interface Judged {
  findings: { ruleId: string; selector: string }[];
  unverified: { ruleId?: string; selector: string; reason: string }[];
}

/**
 * What the contrast rule says of a page, by the script verify injects; the quick check runs on the same page and
 * must say the same.
 */
async function contrastOf(html: string): Promise<Contrast> {
  const root = makeProject({ 'index.html': html });
  const plan = (await check({}, { files: await openProject(root), rules, media: [] })).renderPlan;
  const entry = plan?.pages[0];
  if (!plan || !entry) throw new Error('Expected a plan.');
  const page = await browser.newPage();
  try {
    await page.setContent(html);
    const quick = await page.evaluate<Judged>(designCheckScript());
    await page.addScriptTag({ content: readFileSync(plan.scriptFile, 'utf8') });
    const evidence = await page.evaluate<Judged>(entry.run ?? '');
    const of = ({ findings, unverified }: Judged): Contrast => ({
      findings: findings.filter((f) => f.ruleId === CONTRAST).map((f) => f.selector),
      unverified: unverified
        .filter((u) => u.ruleId === CONTRAST)
        .map((u) => [u.selector, u.reason]),
    });
    expect(of(quick)).toEqual(of(evidence));
    return of(evidence);
  } finally {
    await page.close();
  }
}
const CONTRAST = 'text-contrast-minimum';

async function launch(): Promise<Browser> {
  for (const channel of [undefined, 'msedge', 'chrome']) {
    try {
      return await chromium.launch(channel ? { channel } : {});
    } catch {
      // Try the next browser.
    }
  }
  throw new Error('No browser could be started; install Microsoft Edge or Google Chrome.');
}

let browser: Browser;
beforeAll(async () => {
  browser = await launch();
});
afterAll(async () => {
  await browser?.close();
});

describeFeature(feature, ({ Rule }) => {
  Rule('The script runs in a real browser', ({ RuleScenario }) => {
    RuleScenario('measures-a-page-in-a-browser', ({ Given, When, Then }) => {
      let root: string;
      const findings: string[] = [];
      Given(
        'the built detector script and a page with faint body text and a crowded small button',
        () => {
          root = makeProject({ 'index.html': html });
        },
      );
      When('the script runs in a browser at each planned width', async () => {
        const plan = (await check({}, { files: await openProject(root), rules, media: [] }))
          .renderPlan;
        const entry = plan?.pages[0];
        if (!plan || !entry) throw new Error('Expected a plan.');
        const page = await browser.newPage();
        try {
          await page.setContent(html);
          await page.addScriptTag({ content: readFileSync(plan.scriptFile, 'utf8') });
          for (const width of entry.widths) {
            await page.setViewportSize({ width, height: 900 });
            const evidence = await page.evaluate<{ findings: { ruleId: string }[] }>(
              entry.run ?? '',
            );
            findings.push(...evidence.findings.map((f) => f.ruleId));
          }
        } finally {
          await page.close();
        }
      });
      Then(
        'the evidence holds a "text-contrast-minimum" finding and a "touch-target-minimum" finding',
        () => {
          expect(findings).toContain('text-contrast-minimum');
          expect(findings).toContain('touch-target-minimum');
        },
      );
    });

    RuleScenario('verify-renders-through-playwright', ({ Given, When, Then }) => {
      let root: string;
      let result: ReturnType<typeof spawnSync>;
      Given(
        'a project with "index.html" holding faint body text, and Playwright in its node_modules',
        () => {
          root = makeProject({ 'index.html': html });
          mkdirSync(path.join(root, 'node_modules'));
          symlinkSync(
            path.join(REPO, 'node_modules/playwright-core'),
            path.join(root, 'node_modules/playwright-core'),
            'junction',
          );
        },
      );
      When("the built local server's verify runs in it", () => {
        result = spawnSync(process.execPath, [BUNDLE, 'verify'], { cwd: root, encoding: 'utf8' });
      });
      Then('it prints the contrast finding with its widths', () => {
        expect(result.status, String(result.stderr)).toBe(0);
        const verdict = JSON.parse(String(result.stdout)) as {
          findings: { ruleId: string; widths?: number[] }[];
        };
        const contrast = verdict.findings.find((f) => f.ruleId === 'text-contrast-minimum');
        expect(contrast?.widths?.length).toBeGreaterThan(1);
      });
    });

    RuleScenario('renders-a-page-served-by-a-dev-server', ({ Given, When, Then }) => {
      // The project holds no HTML, as in a framework app: only the address reaches the page.
      const root = makeProject({ 'src/pages/pricing.astro': '' });
      const server = createServer((_request, response) =>
        response.setHeader('content-type', 'text/html').end(html),
      );
      let address = '';
      let verdict: Verdict;
      Given('a page served at a local dev-server address', async () => {
        await new Promise<void>((resolve) => server.listen(0, 'localhost', resolve));
        address = `http://localhost:${(server.address() as AddressInfo).port}/pricing`;
      });
      When('verify is called with that address as a page', async () => {
        try {
          verdict = await verify(
            { pages: [address] },
            { files: await openProject(root), rules, media },
          );
        } finally {
          server.close();
        }
      });
      Then('it renders the served page and returns its rendered findings', () => {
        expect(verdict.coverage.rendered).toEqual([
          { page: address, widths: [390, 768, 1440], missing: [] },
        ]);
        const contrast = verdict.findings.find((f) => f.ruleId === 'text-contrast-minimum');
        expect(contrast?.location).toMatchObject({ page: address });
      });
    });
    RuleScenario('made-up-evidence-cannot-make-a-page-clean', ({ Given, When, Then }) => {
      let root: string;
      let evidence: object[];
      let verdict: Verdict;
      Given('a page with text too pale to read, and a browser that can start', () => {
        root = makeProject({ 'index.html': html });
      });
      When('it is verified with evidence that says nothing was found', async () => {
        const plan = (await check({}, { files: await openProject(root), rules, media })).renderPlan;
        const page = plan?.pages[0];
        if (!plan || !page) throw new Error('Expected a plan.');
        evidence = page.widths.map((width) => ({
          version: plan.version,
          page: page.page,
          planId: page.planId,
          width,
          rulesRun: plan.rules,
          findings: [],
          omitted: [],
          unverified: [],
        }));
        verdict = await verify({ evidence }, { files: await openProject(root), rules, media });
      });
      Then('the page is rendered and the pale text is a finding', () => {
        expect(verdict.findings.map((f) => f.ruleId)).toContain('text-contrast-minimum');
        expect(verdict.result).toBe('findings');
      });
    });

    RuleScenario('svg-words-are-judged-by-their-paint', ({ Given, When, Then }) => {
      let page = '';
      let contrast: Contrast;
      Given('an SVG with pale words on a dark band, and dark words on the same band', () => {
        page = svg(
          '<rect width="400" height="120" fill="#222"/>' +
            '<text x="20" y="40" fill="#eee" id="pale">Pale words</text>' +
            '<text x="20" y="90" fill="#333" id="dark">Dark words</text>',
        );
      });
      When('the page is checked', async () => {
        contrast = await contrastOf(page);
      });
      Then('only the dark words are a contrast finding', () => {
        expect(contrast).toEqual({ findings: ['#dark'], unverified: [] });
      });
    });

    RuleScenario('svg-words-over-a-gradient-are-not-judged', ({ Given, When, Then }) => {
      let page = '';
      let contrast: Contrast;
      Given('an SVG with words over a gradient', () => {
        page = svg(
          GRADIENT +
            '<rect width="400" height="120" fill="url(#g)"/>' +
            '<text x="20" y="40" fill="#777" id="words">Over a gradient</text>',
        );
      });
      When('the page is checked', async () => {
        contrast = await contrastOf(page);
      });
      Then('the words are not judged, with the reason, and are not a finding', () => {
        expect(contrast).toEqual({
          findings: [],
          unverified: [['#words', 'background is a gradient or pattern']],
        });
      });
    });
  });

  Rule(
    'A fixed canvas is held at its exact size and must contain its content',
    ({ RuleScenario }) => {
      // Two 1920 by 1080 slides; the last holds as many lines as it is given.
      const slide = (lines: number) =>
        `<section class="slide">${'<p>A line of the point being made.</p>'.repeat(lines)}</section>`;
      const deck = (last: number) =>
        '<style>body { margin: 0 } .slide { width: 1920px; height: 1080px; box-sizing: border-box; padding: 40px; overflow: hidden }' +
        ' p { font-size: 96px; line-height: 1.5; margin: 0; color: #111 }</style>' +
        `<body>${slide(3)}${slide(last)}</body>`;
      const project = (html: string, medium = 'deck') => {
        const root = makeProject({
          'design/swash.json': '{}',
          'design/work/talk/index.html': html,
          'design/work/talk/manifest.json': JSON.stringify({
            id: 'talk',
            stage: 'layout',
            medium,
            canvas: medium === 'deck' ? 'slide' : 'square',
          }),
        });
        mkdirSync(path.join(root, 'node_modules'));
        symlinkSync(
          path.join(REPO, 'node_modules/playwright-core'),
          path.join(root, 'node_modules/playwright-core'),
          'junction',
        );
        return root;
      };
      const fitsFindings = async (root: string) =>
        (await verify({}, { files: await openProject(root), rules, media })).findings.filter(
          (f) => f.ruleId === 'fits-the-canvas',
        );

      RuleScenario('renders-a-fixed-canvas-and-reports-spill', ({ Given, When, Then }) => {
        let root: string;
        let findings: Verdict['findings'] = [];
        Given("a deck page at 1920 by 1080 whose last slide's text runs past the bottom", () => {
          root = project(deck(9));
        });
        When('it is verified', async () => {
          findings = await fitsFindings(root);
        });
        Then(
          'the render plan holds the canvas 1920 by 1080 and fits-the-canvas names that slide',
          async () => {
            const plan = (await check({}, { files: await openProject(root), rules, media }))
              .renderPlan;
            expect(plan?.pages[0]?.canvases).toEqual([{ width: 1920, height: 1080 }]);
            expect(
              findings.map((f) => ('selector' in f.location ? f.location.selector : '')),
            ).toEqual(['html > body > section.slide:nth-of-type(2)']);
          },
        );
      });

      RuleScenario('reports-a-fixed-canvas-page-that-scrolls', ({ Given, When, Then }) => {
        let root: string;
        let verdict: Verdict;
        Given('a social image page whose content is taller than its square canvas', () => {
          root = project(
            '<style>body { margin: 0 } main { height: 1300px; background: #fde68a } p { font-size: 80px; margin: 0; color: #111 }</style><main><p>One message</p></main>',
            'social-image',
          );
        });
        When('it is verified', async () => {
          verdict = await verify({}, { files: await openProject(root), rules, media });
        });
        Then(
          'fits-the-canvas reports the page and every canvas of the image is rendered at its own height',
          async () => {
            const found = verdict.findings.filter((f) => f.ruleId === 'fits-the-canvas');
            expect(found).toMatchObject([
              { observed: 'the page scrolls past its canvas', widths: [1080, 1200] },
            ]);
            const plan = (await check({}, { files: await openProject(root), rules, media }))
              .renderPlan;
            expect(plan?.pages[0]?.canvases).toEqual([
              { width: 1080, height: 1080 },
              { width: 1080, height: 1350 },
              { width: 1080, height: 1920 },
              { width: 1200, height: 630 },
            ]);
          },
        );
      });

      RuleScenario('reports-nothing-when-the-slides-fit', ({ Given, When, Then }) => {
        let root: string;
        let findings: Verdict['findings'] = [];
        Given('a deck page at 1920 by 1080 whose slides all fit', () => {
          root = project(deck(3));
        });
        When('it is verified', async () => {
          findings = await fitsFindings(root);
        });
        Then('fits-the-canvas finds nothing', () => {
          expect(findings).toEqual([]);
        });
      });

      RuleScenario('holds-a-talk-deck-to-its-text-floor', ({ Given, When, Then }) => {
        // One slide: a large point and a source line far below the floor of a talk.
        const marked = (reading: string) =>
          `<!doctype html><html data-reading="${reading}"><head><style>body { margin: 0 } .slide { width: 1920px; height: 1080px; box-sizing: border-box; padding: 40px; overflow: hidden }` +
          ' h1 { font-size: 96px; margin: 0; color: #111 } small { display: block; font-size: 24px; margin-top: 40px; color: #111 }</style></head>' +
          '<body><section class="slide"><h1>One point</h1><small>Source: the annual report</small></section></body></html>';
        const floorFindings = async (root: string) =>
          (await verify({}, { files: await openProject(root), rules, media })).findings.filter(
            (f) => f.ruleId === 'talk-text-minimum',
          );
        let talk: Verdict['findings'] = [];
        let alone: Verdict['findings'] = [];
        let roots: string[] = [];
        Given(
          'a deck page marked as a talk with a small source line, and the same page marked as read alone',
          () => {
            roots = [project(marked('talk')), project(marked('alone'))];
          },
        );
        When('each is verified', async () => {
          talk = await floorFindings(roots[0] ?? '');
          alone = await floorFindings(roots[1] ?? '');
        });
        Then(
          'talk-text-minimum names the source line of the talk and finds nothing in the deck read alone',
          () => {
            expect(talk.map((f) => ('selector' in f.location ? f.location.selector : ''))).toEqual([
              'html > body > section.slide > small',
            ]);
            expect(alone).toEqual([]);
          },
        );
      });

      RuleScenario(
        'holds-a-social-image-headline-to-its-thumbnail-floor',
        ({ Given, When, Then }) => {
          // One square canvas whose headline is marked; the floor is judged on the headline as the thumbnail shows it.
          const image = (headlinePx: number, reading = 'glance') =>
            `<!doctype html><html data-reading="${reading}"><head><style>body { margin: 0 } .canvas { width: 1080px; height: 1080px; box-sizing: border-box; padding: 80px; overflow: hidden }` +
            ` h1 { font-size: ${headlinePx}px; margin: 0; color: #111 } small { display: block; font-size: 28px; margin-top: 40px; color: #111 }</style></head>` +
            '<body><section class="canvas"><h1 data-headline>Open late</h1><small>Thursdays until nine</small></section></body></html>';
          const floorFindings = async (root: string) =>
            (await verify({}, { files: await openProject(root), rules, media })).findings.filter(
              (f) => f.ruleId === 'thumbnail-text-minimum',
            );
          let small: Verdict['findings'] = [];
          let large: Verdict['findings'] = [];
          let unmarked: Verdict['findings'] = [];
          let unjudged: string[][] = [];
          let roots: string[] = [];
          Given(
            'a social image page marked as glanced at, with a headline that is large on the canvas but small once the image is shrunk to a thumbnail, the same page with a larger headline, and the small one on a page not marked as glanced at',
            () => {
              roots = [
                project(image(40), 'social-image'),
                project(image(120), 'social-image'),
                project(image(40, 'alone'), 'social-image'),
              ];
            },
          );
          When('each is verified', async () => {
            small = await floorFindings(roots[0] ?? '');
            large = await floorFindings(roots[1] ?? '');
            unmarked = await floorFindings(roots[2] ?? '');
            // A headline that cannot be judged (none marked, or drawn in an SVG) is reported, never passed silently.
            const reasons = async (html: string) =>
              (
                await verify(
                  {},
                  { files: await openProject(project(html, 'social-image')), rules, media },
                )
              ).coverage.unverified
                .filter((u) => u.ruleId === 'thumbnail-text-minimum')
                .map((u) => u.reason);
            unjudged = [
              await reasons(image(40).replace(' data-headline', '')),
              await reasons(
                image(40).replace(
                  '<h1 data-headline>Open late</h1>',
                  '<svg data-headline width="400" height="100"><text y="40" fill="#111">Open late</text></svg>',
                ),
              ),
            ];
          });
          Then(
            'thumbnail-text-minimum names the small headline and finds nothing on the other two',
            () => {
              expect(
                small.map((f) => ('selector' in f.location ? f.location.selector : '')),
              ).toContain('html > body > section.canvas > h1');
              expect(large).toEqual([]);
              expect(unmarked).toEqual([]);
              expect(unjudged[0]?.join(' ')).toMatch(/No visible element is marked data-headline/);
              expect(unjudged[1]?.join(' ')).toMatch(/scaled by its viewBox/);
            },
          );
        },
      );
    },
  );
});

async function collector(): Promise<string> {
  const result = await build({
    entryPoints: [path.join(REPO, 'packages/checks/src/browser/collect.ts')],
    bundle: true,
    format: 'iife',
    globalName: 'collector',
    write: false,
  });
  return result.outputFiles[0]?.text ?? '';
}

test('collector records the fields used to identify a card', async () => {
  const page = await browser.newPage();
  try {
    await page.setContent(
      '<style>#card { width: 80px; padding: 5px; border: 2px solid red; box-shadow: 1px 2px 3px black; background: blue }</style><main><div id="card">Card</div></main>',
    );
    await page.addScriptTag({ content: await collector() });
    const snapshot = await page.evaluate<
      {
        selector: string;
        parent: number | null;
        boxShadow: string;
        padding: { top: number };
        border: { left: { width: number; colour: { r: number } } };
        backgroundColor: { b: number };
      }[]
    >('collector.collect()');
    const card = snapshot.find((e) => e.selector === '#card');
    expect(card).toMatchObject({
      padding: { top: 5 },
      border: { left: { width: 2, colour: { r: 255 } } },
      backgroundColor: { b: 255 },
    });
    expect(card?.boxShadow).not.toBe('none');
    expect(card?.parent).not.toBeNull();
  } finally {
    await page.close();
  }
});

test('collector records dimensions and overflow for clipped text', async () => {
  const page = await browser.newPage({ viewport: { width: 390, height: 900 } });
  try {
    await page.setContent(
      '<style>#clip { width: 80px; overflow: hidden; white-space: nowrap }</style><div id="clip">averyveryveryveryverylongword</div>',
    );
    await page.addScriptTag({ content: await collector() });
    const snapshot = await page.evaluate<
      {
        selector: string;
        scroll: { width: number };
        client: { width: number };
        overflowX: string;
        overflowY: string;
        textOverflow: string;
      }[]
    >('collector.collect()');
    const root = snapshot.find((e) => e.selector === 'html');
    const clip = snapshot.find((e) => e.selector === '#clip');
    expect(root?.client.width).toBe(390);
    expect(clip?.overflowX).toBe('hidden');
    expect(clip?.overflowY).toBe('hidden');
    expect(clip?.textOverflow).toBe('clip');
    expect(clip?.client.width).toBe(80);
    expect(clip?.scroll.width).toBeGreaterThan(80);
  } finally {
    await page.close();
  }
});

// Card known-bugs-after-0-1-1, point 1: the other ways paint beneath SVG words can or can't be known.
const dark = '<rect width="400" height="120" fill="#222"/>';
const words = (attributes: string) =>
  `<text x="20" y="40" id="words" ${attributes}>Some words</text>`;
const JUDGED: Contrast = { findings: ['#words'], unverified: [] };
const CLEAN: Contrast = { findings: [], unverified: [] };
const unknown = (reason: string): Contrast => ({ findings: [], unverified: [['#words', reason]] });

test.each<[string, string, Contrast]>([
  ['pale words with no shape, against the page', words('fill="#ddd"'), JUDGED],
  [
    'a shape drawn after the words is not beneath them',
    words('fill="#222"') + dark.replace('#222', 'none'),
    CLEAN,
  ],
  [
    'the topmost covering shape counts',
    dark + '<rect width="400" height="120" fill="#fff"/>' + words('fill="#222"'),
    CLEAN,
  ],
  [
    'a circle whose box, not its paint, holds the words',
    '<circle cx="300" cy="300" r="300" fill="#222"/>' + words('fill="#222"'),
    CLEAN,
  ],
  [
    'a shape in defs is not painted',
    '<defs><rect width="400" height="120" fill="#222"/></defs>' + words('fill="#222"'),
    CLEAN,
  ],
  [
    'a shape under part of the words',
    '<rect width="50" height="120" fill="#222"/>' + words('fill="#222"'),
    unknown('a shape covers only part of the words'),
  ],
  [
    'a stroke across the words',
    '<line x1="0" y1="35" x2="400" y2="35" stroke="#222" stroke-width="6"/>' + words('fill="#222"'),
    unknown('a shape covers only part of the words'),
  ],
  [
    'a thick stroke under all of the words',
    '<line x1="0" y1="35" x2="400" y2="35" stroke="#222" stroke-width="60"/>' +
      words('fill="#333"'),
    JUDGED,
  ],
  [
    'a pattern beneath',
    '<defs><pattern id="p" width="4" height="4" patternUnits="userSpaceOnUse"><rect width="2" height="2"/></pattern></defs><rect width="400" height="120" fill="url(#p)"/>' +
      words('fill="#222"'),
    unknown('background is a gradient or pattern'),
  ],
  [
    'an image beneath',
    '<image width="400" height="120" preserveAspectRatio="none" href="data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\'/%3E"/>' +
      words('fill="#222"'),
    unknown('background is an image or copied content'),
  ],
  [
    'a clipped shape beneath',
    '<clipPath id="c"><rect width="10" height="10"/></clipPath><rect width="400" height="120" fill="#222" clip-path="url(#c)"/>' +
      words('fill="#222"'),
    unknown('background is clipped, masked or filtered'),
  ],
  [
    'a translucent shape beneath',
    '<rect width="400" height="120" fill="#222" fill-opacity="0.5"/>' + words('fill="#222"'),
    unknown('a shape beneath the words is translucent'),
  ],
  [
    'a translucent group beneath',
    `<g opacity="0.5">${dark}</g>` + words('fill="#222"'),
    unknown('a shape beneath the words is translucent'),
  ],
  [
    'words in a translucent group',
    `<g opacity="0.5">${words('fill="#ddd"')}</g>`,
    unknown('element or an ancestor is translucent'),
  ],
  [
    'words with translucent fill',
    words('fill="#222" fill-opacity="0.5"'),
    unknown('element or an ancestor is translucent'),
  ],
  [
    'words with an outline',
    words('fill="#fff" stroke="#000" stroke-width="6" paint-order="stroke"'),
    unknown('the words have an outline'),
  ],
  [
    'a see-through shape beneath paints nothing',
    '<rect width="400" height="120" fill="transparent"/><rect width="400" height="120" fill="#000" fill-opacity="0"/>' +
      words('fill="#ddd"'),
    JUDGED,
  ],
  [
    'a shape painted from where it is used',
    '<rect width="400" height="120" fill="context-fill"/>' + words('fill="#ddd"'),
    unknown('background is painted from elsewhere'),
  ],
  ['words with no fill', words('fill="none" stroke="#222"'), unknown('the words have no fill')],
  [
    'words filled with a gradient',
    GRADIENT + words('fill="url(#g)"'),
    unknown('the words are filled with a gradient or pattern'),
  ],
  [
    'a tspan with its own fill',
    dark + '<text x="20" y="40" fill="#eee"><tspan id="words" fill="#333">Dim</tspan></text>',
    JUDGED,
  ],
])('judges SVG words: %s', async (_name, inside, expected) => {
  expect(await contrastOf(svg(inside))).toEqual(expected);
});

test('judges HTML text in a page with an SVG as before', async () => {
  const html =
    '<body style="color:#ddd"><svg width="10" height="10"></svg><p id="words" style="fill:#000">Pale</p></body>';
  expect(await contrastOf(html)).toEqual(JUDGED);
});
