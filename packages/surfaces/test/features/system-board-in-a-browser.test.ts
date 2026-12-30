// From ../prism tests/slow/system-board.test.ts at e84c223: the rule of system-board.feature that needs a real
// browser, on the board tool's pages.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { describeFeature, loadFeatureFromText } from '@amiceli/vitest-cucumber';
import type { Browser } from 'playwright-core';
import { expect, test } from 'vitest';
import {
  checkProject,
  launch,
  makeProject,
  projectAndWriteBoard,
  REPO,
  sampleWithBoard,
  writeBoard,
} from '../support';

const text = readFileSync(path.join(REPO, 'specs/features/system-board.feature'), 'utf8');
const feature = loadFeatureFromText(
  `Feature: System board\n  Rule: The board works when opened from disk\n${text.slice(text.indexOf('    @system'))}`,
);

describeFeature(feature, ({ Rule }) => {
  Rule('The board works when opened from disk', ({ RuleScenario }) => {
    RuleScenario('opens-from-disk-and-shows-the-views-in-a-browser', ({ Given, Then }) => {
      let browser: Browser | undefined;
      let root = '';
      Given('the board of the sample "app-settings" opened from disk in a browser', async () => {
        root = await sampleWithBoard('app-settings');
        browser = await launch();
      });
      Then(
        'its eight views are visible, no request fails, and no text overlaps at 390 and 1440 wide',
        async () => {
          if (!browser) throw new Error('No browser could be started');
          try {
            for (const width of [390, 1440]) {
              const page = await browser.newPage({ viewport: { width, height: 900 } });
              const failures: string[] = [];
              page.on('requestfailed', (request) => failures.push(request.url()));
              await page.goto(pathToFileURL(path.join(root, 'design/board/index.html')).href);
              for (const id of [
                'tokens',
                'brand-kit',
                'components',
                'pages',
                'stress',
                'layouts',
                'directions',
                'work',
              ])
                expect(await page.locator(`#${id}`).isVisible()).toBe(true);
              expect(failures).toEqual([]);
              const result = await page.evaluate(() => {
                const nodes = [...document.querySelectorAll('body *')].filter(
                  (element) =>
                    element.children.length === 0 &&
                    element.checkVisibility() &&
                    element.textContent.trim() &&
                    element.getBoundingClientRect().width &&
                    element.getBoundingClientRect().height,
                );
                const overlaps: string[] = [];
                for (let i = 0; i < nodes.length; i++)
                  for (let j = i + 1; j < nodes.length; j++) {
                    const a = nodes[i];
                    const b = nodes[j];
                    if (!a || !b) continue;
                    // Line by line: the box round a wrapped name also covers the words before it.
                    const covers = [...a.getClientRects()].some((x) =>
                      [...b.getClientRects()].some(
                        (y) =>
                          x.left < y.right &&
                          x.right > y.left &&
                          x.top < y.bottom &&
                          x.bottom > y.top,
                      ),
                    );
                    if (covers) overlaps.push(`${a.textContent.trim()} / ${b.textContent.trim()}`);
                  }
                return {
                  scroll: document.documentElement.scrollWidth,
                  client: document.documentElement.clientWidth,
                  overlaps,
                };
              });
              expect(result.scroll).toBeLessThanOrEqual(result.client);
              expect(result.overlaps).toEqual([]);
              await page.close();
            }
          } finally {
            await browser.close();
          }
        },
      );
    });
    RuleScenario('draws-a-logo-when-opened-from-disk', ({ Given, Then }) => {
      let root = '';
      Given(
        'a project with "design/brand/logo.svg" whose board is opened from disk in a browser',
        async () => {
          root = makeProject({
            'design/swash.json': '{}',
            'design/brand/brief.md':
              '---\nid: brief\nname: Lumen\nregisters: [calm]\nmedia: [web]\naudience: People.\njob: Start.\n---\n\n# Brief\n',
            'design/brand/logo.svg':
              '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><rect width="10" height="10"/></svg>',
            'design/tokens/color.json': JSON.stringify({
              color: {
                background: {
                  $type: 'color',
                  $value: { colorSpace: 'srgb', components: [1, 1, 1] },
                },
                foreground: {
                  $type: 'color',
                  $value: { colorSpace: 'srgb', components: [0, 0, 0] },
                },
              },
            }),
          });
          await projectAndWriteBoard(root);
        },
      );
      Then("no request fails and the hero tile's mark is painted by the logo", async () => {
        const browser = await launch();
        try {
          const page = await browser.newPage();
          const failures: string[] = [];
          page.on('requestfailed', (request) => failures.push(request.url()));
          await page.goto(pathToFileURL(path.join(root, 'design/board/index.html')).href);
          const mark = page.locator('.brand-hero .brand-logo');
          await mark.scrollIntoViewIfNeeded();
          await page.waitForLoadState('networkidle');
          // A browser refuses a mask read from a file on disk, which shows only as a failed request.
          expect(failures).toEqual([]);
          expect(await mark.evaluate((m) => getComputedStyle(m).maskImage)).toMatch(
            /^url\("data:image\/svg\+xml,/,
          );
        } finally {
          await browser.close();
        }
      });
    });
    RuleScenario('shows-a-before-copy-with-its-own-styles', ({ Given, Then }) => {
      let browser: Browser;
      let root = '';
      Given('the board of the sample "app-settings" opened from disk in a browser', async () => {
        root = await sampleWithBoard('app-settings');
        browser = await launch();
      });
      Then(
        'the Before preview of the note "who-sees-it-under-headings" loads "styles/settings.css" from the project',
        async () => {
          try {
            const page = await browser.newPage();
            await page.goto(pathToFileURL(path.join(root, 'design/board/index.html')).href);
            const frame = page
              .locator('#work article')
              .filter({ hasText: 'who-sees-it-under-headings' })
              .locator('iframe')
              .first();
            const element = await frame.elementHandle();
            const inner = await element.contentFrame();
            const link = inner?.locator('link[href$="styles/settings.css"]');
            expect(await link?.count()).toBe(1);
            expect(await link?.evaluate((l: HTMLLinkElement) => [l.href, !!l.sheet])).toEqual([
              pathToFileURL(path.join(root, 'styles/settings.css')).href,
              true,
            ]);
          } finally {
            await browser.close();
          }
        },
      );
    });
  });
});

test('Stress frames load and long content is checked', async () => {
  const root = makeProject({
    'design/swash.json': JSON.stringify({
      pages: [{ id: 'home', title: 'Home', file: 'index.html', widths: [390] }],
    }),
    'design/tokens/color.json': JSON.stringify({
      color: { primary: { $type: 'color', $value: { colorSpace: 'srgb', components: [1, 0, 0] } } },
    }),
    'index.html':
      '<!doctype html><html><body><p style="width:100px;white-space:nowrap;overflow:hidden">Hello</p></body></html>',
  });
  await writeBoard(root);
  const plan = (await checkProject(root)).renderPlan;
  if (!plan) throw new Error('Missing render plan');
  const browser = await launch();
  try {
    const page = await browser.newPage();
    await page.goto(pathToFileURL(path.join(root, 'design/board/index.html')).href);
    const frames = page.locator('#stress iframe');
    expect(await frames.count()).toBe(4);
    for (const frame of await frames.all()) {
      const inner = await (await frame.elementHandle()).contentFrame();
      expect(await inner?.locator('body').count()).toBe(1);
    }
    const entry = plan.pages.find((p) => p.page === 'design/board/stress/home/long.html');
    if (!entry) throw new Error('Missing stress page');
    await page.goto(pathToFileURL(path.join(root, entry.page)).href);
    await page.setViewportSize({ width: 390, height: 900 });
    await page.addScriptTag({ content: readFileSync(plan.scriptFile, 'utf8') });
    const evidence = await page.evaluate<{ findings: { ruleId: string }[] }>(entry.run ?? '');
    expect(evidence.findings.some((f) => f.ruleId === 'content-fits')).toBe(true);
  } finally {
    await browser.close();
  }
});
