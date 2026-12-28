// The two verdicts a person is shown on a freshly generated palette: the pairs the board and the kit list, and
// the contrast rules run over the kit page as it is rendered.
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { describeFeature, loadFeature } from '@amiceli/vitest-cucumber';
import { applyTool, generateTool } from '@swash/system';
import type { Browser, Page } from 'playwright-core';
import { formatHex } from 'culori';
import { afterAll, expect, it } from 'vitest';
import { launch, makeProject, projectAndWriteBoard, read, REPO, writeBoard } from '../support';

const feature = await loadFeature(path.join(REPO, 'specs/features/kit-and-board-agree.feature'));
let browser: Browser | undefined;
afterAll(() => browser?.close());

/** A project holding a palette as the colour generator made it and `apply` wrote it. */
async function generatedProject(brand: string, scheme = 'analogous'): Promise<string> {
  const root = makeProject({ 'design/swash.json': '{}' });
  await generateTool.run({ generator: 'colour', input: { brand, scheme }, write: true }, root);
  await applyTool(() => new Date(2026, 11, 12)).run(
    {
      proposal: 'colour-0',
      note: { id: 'palette', decision: 'Use it.', reasonType: 'preference', why: 'Chosen.' },
    },
    root,
  );
  return root;
}

async function open(root: string, file: string): Promise<Page> {
  browser ??= await launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  await page.goto(pathToFileURL(path.join(root, 'design/board', file)).href);
  return page;
}

/** Each listed pair of each theme with its result, in a stable order. */
const listed = (page: Page, theme: string) =>
  page
    .locator(`${theme} [data-pair]`)
    .evaluateAll((elements) =>
      elements
        .map((e) => `${e.getAttribute('data-pair')}: ${e.querySelector('div')?.textContent}`)
        .sort(),
    );

describeFeature(feature, ({ Scenario }) => {
  Scenario('shows-the-same-verdict-on-board-and-kit', ({ Given, When, Then }) => {
    let root: string;
    Given('a generated palette applied to the design folder', async () => {
      root = await generatedProject('#0e8f8f');
    });
    When('the board and the kit are written', async () => {
      await projectAndWriteBoard(root);
    });
    Then(
      'both list the same pairs with the same results, and a fresh palette shows no failures on either',
      async () => {
        const board = await open(root, 'index.html');
        const kit = await open(root, 'kit.html');
        for (const theme of ['light', 'dark']) {
          const onBoard = await listed(board, `.palette-panel[data-theme="${theme}"]`);
          const onKit = await listed(kit, `.guide-theme[data-theme="${theme}"]`);
          expect(onKit).toEqual(onBoard);
          expect(onBoard.length).toBeGreaterThan(20);
          expect(onBoard.filter((line) => !line.includes('meets'))).toEqual([]);
        }
      },
    );
  });

  Scenario('sets-kit-text-on-pairs-that-pass', ({ Given, When, Then }) => {
    const roots: string[] = [];
    const failing: string[] = [];
    Given('a generated palette applied to the design folder', async () => {
      for (const [brand, scheme] of [
        ['#0e8f8f', 'analogous'],
        ['#0e8f8f', 'dark-with-accent'],
        ['#f2c21b', 'analogous'],
        ['#7a3cff', 'analogous'],
      ] as const)
        roots.push(await generatedProject(brand, scheme));
    });
    When('the kit page is rendered and verified', async () => {
      for (const root of roots) {
        await projectAndWriteBoard(root);
        const page = await open(root, 'kit.html');
        // The tune panel runs the contrast rules over the page again when told it was toggled. One faint line is planted, so an
        // empty list can't pass for a page that was never measured.
        await page.evaluate(() => {
          const faint = document.createElement('p');
          faint.textContent = 'planted';
          faint.style.cssText = 'color:#ddd;background:#fff';
          document.querySelector('main')!.append(faint);
          document.querySelector<HTMLDetailsElement>('.swash-tune-contrast')!.open = true;
          // Closed, then opened again.
          document.dispatchEvent(new Event('swash-tune-toggle'));
          document.dispatchEvent(new Event('swash-tune-toggle'));
        });
        await page.waitForSelector('.swash-tune-contrast li:has-text("planted")', {
          state: 'attached',
        });
        const found = await page.locator('.swash-tune-contrast li').allTextContents();
        failing.push(...found.filter((line) => !line.startsWith('"planted"')));
        await page.close();
      }
    });
    Then('no text on the kit page falls below its contrast floor', () => {
      expect(failing).toEqual([]);
    });
  });
});

// The last four were shown below a floor in 8 bits by a generator that judged unrounded values.
const BRANDS = [
  ...Array.from({ length: 12 }, (_, i) =>
    formatHex({ mode: 'oklch', l: [0.3, 0.55, 0.75, 0.93][i % 4] ?? 0.5, c: 0.12, h: i * 30 }),
  ),
  '#3a0014',
  '#782445',
  '#a8506f',
  '#4c323a',
];

const SCHEMES = ['analogous', 'complementary', 'monochrome', 'dark-with-accent'];

it('counts the pairs below their floor again as the palette is tuned', async () => {
  const root = await generatedProject('#0e8f8f');
  await projectAndWriteBoard(root);
  const page = await open(root, 'kit.html');
  await page.click('#swash-tune summary:text("color")');
  await page
    .locator('.swash-tune-token', { hasText: 'color.ink' })
    .first()
    .locator('input[type=range]')
    .first()
    .fill('0.9');
  const summary = page.locator('.guide-theme[data-theme="light"] .guide-checked summary');
  await expect.poll(() => summary.textContent()).toMatch(/, [1-9]\d* below their floor$/);
  await page.close();
});

it('lists no pair below its floor on the board, over brands around the hue circle', async () => {
  const below: string[] = [];
  for (const [i, brand] of BRANDS.entries()) {
    const root = await generatedProject(brand, SCHEMES[i % SCHEMES.length]);
    await writeBoard(root);
    const failing = read(root, 'design/board/index.html').match(
      /data-pair="[^"]*"(?:(?!data-pair)[\s\S])*?below \d/g,
    );
    below.push(...(failing ?? []).map((tile) => `${brand} ${tile}`));
  }
  expect(below).toEqual([]);
}, 30_000);
