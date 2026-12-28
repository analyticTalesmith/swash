import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync, existsSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { describeFeature, loadFeature } from '@amiceli/vitest-cucumber';
import JSZip from 'jszip';
import { chromium, type Browser } from 'playwright-core';
import { afterAll, beforeAll, expect } from 'vitest';

const REPO = path.resolve(import.meta.dirname, '../../..');
const feature = await loadFeature(
  path.join(REPO, 'specs/features/present-and-export-a-deck.feature'),
);
const EXPORT = path.join(REPO, 'plugin/scripts/export-deck.mjs');
const DECK = readFileSync(path.join(REPO, 'plugin/test/fixtures/deck-present/deck.html'), 'utf8');
// The deck's script is the design-deck skill's own, put in the deck as a run of the skill puts it.
const PRESENT = readFileSync(path.join(REPO, 'plugin/skills/design-deck/present.js'), 'utf8');
const FIGURE =
  '<svg viewBox="0 0 400 200" width="800" height="400" role="img" aria-label="Idle days"><rect x="20" y="40" width="60" height="140" fill="#f2a900"/><rect x="120" y="90" width="60" height="90" fill="#3fb6a8"/></svg>';

const NOTES = [
  'Welcome everyone. Name the quarter, then the three changes.',
  'Pause on the number. The old average was sixteen days.',
  'Reveal the three moves one at a time.',
  'Read the source aloud before the next slide.',
  'Say the amount once, then stop.',
];
const TITLES = [
  'Harbour quarter',
  'Berths filled faster',
  'One ship, three moves',
  'Idle days, by month',
  'Fund the second crane',
];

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
let scratch: string;
beforeAll(async () => {
  browser = await launch();
  scratch = mkdtempSync(path.join(os.tmpdir(), 'swash-present-'));
});
afterAll(async () => {
  await browser?.close();
  if (scratch) rmSync(scratch, { recursive: true, force: true });
});

/** The deck as a run of the skill leaves it: its script in, and a figure in the slide that has room for one. */
function writeDeck(name: string, withFigure: boolean) {
  const file = path.join(scratch, `${name}.html`);
  writeFileSync(
    file,
    DECK.replace('<!--DECK-SCRIPT-->', `<script>${PRESENT}</script>`).replace(
      '<!--FIGURE-->',
      withFigure ? FIGURE : '',
    ),
  );
  return file;
}

/** Exports the deck; returns the .pptx's parts and what the script printed. */
async function exportDeck(file: string) {
  const pdf = file.replace(/\.html$/, '.pdf');
  const report = execFileSync(process.execPath, [EXPORT, file, pdf], { encoding: 'utf8' });
  const pptx = pdf.replace(/\.pdf$/, '.pptx');
  expect(existsSync(pptx), 'the .pptx beside the PDF').toBe(true);
  const zip = await JSZip.loadAsync(readFileSync(pptx));
  const part = (name: string) => zip.file(name)!.async('string');
  const slideNames = Object.keys(zip.files)
    .filter((n) => /^ppt\/slides\/slide\d+\.xml$/.test(n))
    .sort((a, b) => Number(/(\d+)\.xml/.exec(a)![1]) - Number(/(\d+)\.xml/.exec(b)![1]));
  return { report, zip, part, slideNames };
}

/** The text of every run in a part, in order. */
const texts = (xml: string) => [...xml.matchAll(/<a:t>([^<]*)<\/a:t>/g)].map((m) => m[1]!);

describeFeature(feature, ({ Scenario }) => {
  Scenario('presents-a-deck-with-speaker-notes', ({ Given, When, Then }) => {
    let file = '';
    let page: Awaited<ReturnType<Browser['newPage']>>;
    Given('a built deck with notes on its slides', () => {
      file = writeDeck('present', false);
    });
    When('it is opened at #present', async () => {
      page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
      await page.goto(`${pathToFileURL(file).href}#present`);
    });
    Then(
      'the first slide fills the screen and the speaker view shows its notes and the next slide',
      async () => {
        try {
          // The first slide fills the window and is the only one showing, with its number.
          const first = await page.locator('section[data-swash-id="title"]').boundingBox();
          expect(first).toMatchObject({ x: 0, y: 0, width: 1600, height: 900 });
          expect(await page.locator('section[data-swash-id="berths"]').isVisible()).toBe(false);
          expect(await page.locator('.present-number').innerText()).toBe('1 / 5');

          // The speaker view opens on a key and shows the notes and the next slide.
          const popup = page.waitForEvent('popup');
          await page.keyboard.press('s');
          const speaker = await popup;
          await expect.poll(() => speaker.locator('body').innerText()).toContain(NOTES[0]);
          const view = await speaker.locator('body').innerText();
          expect(view).toContain(TITLES[1]);
          expect(view).not.toContain(NOTES[1]);

          // A key steps a slide's builds one at a time, then the slide; the view and the number follow.
          await page.keyboard.press('ArrowRight');
          await page.keyboard.press('ArrowRight');
          expect(await page.locator('.present-number').innerText()).toBe('3 / 5');
          const steps = page.locator('section[data-swash-id="steps"] [data-build]');
          const shown = async () =>
            Promise.all(
              [0, 1, 2].map(
                async (i) =>
                  (await steps.nth(i).evaluate((e) => getComputedStyle(e).opacity)) === '1',
              ),
            );
          expect(await shown()).toEqual([false, false, false]);
          await page.keyboard.press('ArrowRight');
          expect(await shown()).toEqual([true, false, false]);
          await page.keyboard.press('ArrowLeft');
          expect(await shown()).toEqual([false, false, false]);
          await expect.poll(() => speaker.locator('body').innerText()).toContain(NOTES[2]);
        } finally {
          await page.close();
        }
      },
    );
  });

  Scenario('exports-a-deck-to-powerpoint', ({ Given, When, Then }) => {
    let file = '';
    let result: Awaited<ReturnType<typeof exportDeck>>;
    Given('a built deck of five slides', () => {
      file = writeDeck('export', false);
    });
    When('the deck is exported', async () => {
      result = await exportDeck(file);
    });
    Then(
      'a .pptx with five slides opens, its titles are editable text and its notes are speaker notes',
      async () => {
        expect(result.slideNames).toHaveLength(5);
        for (const [i, name] of result.slideNames.entries()) {
          const xml = await result.part(name);
          // The title is a text run, and nothing on the slide is a picture.
          expect(texts(xml), name).toContain(TITLES[i]);
          expect(xml, name).not.toContain('<p:pic>');
        }
        // Each note is on a notes slide of its own, in order.
        const notes = Object.keys(result.zip.files)
          .filter((n) => /^ppt\/notesSlides\/notesSlide\d+\.xml$/.test(n))
          .sort((a, b) => Number(/(\d+)\.xml/.exec(a)![1]) - Number(/(\d+)\.xml/.exec(b)![1]));
        expect(notes).toHaveLength(5);
        for (const [i, name] of notes.entries())
          expect(texts(await result.part(name)), name).toContain(NOTES[i]);
        // The kit's fonts and colours are the file's theme.
        const theme = await result.part('ppt/theme/theme1.xml');
        expect(theme).toContain('typeface="Fraunces"');
        expect(theme).toContain('typeface="Inter"');
        for (const hex of ['0B1D3A', 'F4F1EA', 'F2A900', '3FB6A8'])
          expect(theme.toUpperCase(), hex).toContain(`"${hex}"`);
        // Text in a padded box sits inside the padding: the chip's words start right of its shape's edge.
        const shapes = (await result.part(result.slideNames[4]!)).split('<p:sp>').slice(1);
        const xOf = (shape: string) => Number(/<a:off x="(\d+)"/.exec(shape)![1]);
        const chip = shapes.find((x) => x.includes('F2A900') && !x.includes('<a:t>'))!;
        const words = shapes.find((x) => x.includes('>Approve<'))!;
        expect(xOf(words)).toBeGreaterThan(xOf(chip));
        // The first slide's ground is the kit's.
        expect((await result.part(result.slideNames[0]!)).toUpperCase()).toContain('0B1D3A');
      },
    );
  });

  Scenario('reports-a-slide-exported-as-a-picture', ({ Given, When, Then }) => {
    let file = '';
    let result: Awaited<ReturnType<typeof exportDeck>>;
    Given('a slide whose layout has no native PowerPoint form', () => {
      file = writeDeck('picture', true);
    });
    When('the deck is exported', async () => {
      result = await exportDeck(file);
    });
    Then('the report names that slide as exported as a picture', async () => {
      expect(result.report).toMatch(/exported as a picture: figure\b/i);
      expect(result.report).not.toMatch(/exported as a picture: (title|berths|steps|ask)\b/i);
      // The picture slide is one picture; the others stay text.
      expect(result.slideNames).toHaveLength(5);
      for (const [i, name] of result.slideNames.entries()) {
        const xml = await result.part(name);
        if (i === 3) expect(xml).toContain('<p:pic>');
        else expect(xml).not.toContain('<p:pic>');
      }
    });
  });
});
