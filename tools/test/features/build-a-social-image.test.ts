import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { designCheckScript } from '../design-check-script';
import { describeFeature, loadFeature } from '@amiceli/vitest-cucumber';
import { chromium, type Browser } from 'playwright-core';
import { afterAll, beforeAll, expect, test } from 'vitest';
import { shippedCorpus } from '@swash/knowledge';
// @ts-expect-error The plugin's script is plain JavaScript with no types; it is read as the plugin ships it.
import { parseShot } from '../../../plugin/scripts/export-image.mjs';

const REPO = path.resolve(import.meta.dirname, '../../..');
const feature = await loadFeature(path.join(REPO, 'specs/features/build-a-social-image.feature'));
const CHECK = designCheckScript();
const EXPORT = path.join(REPO, 'plugin/scripts/export-image.mjs');
// The output of two real design-social-image runs (2026-12-13): an announcement at
// every canvas of the medium, and a three-frame carousel at the portrait canvas.
const RUNS = path.join(REPO, 'plugin/test/fixtures/design-social-image');
const medium = shippedCorpus().find((e) => e.kind === 'medium' && e.id === 'social-image');
const CANVASES = (medium?.canvases ?? []).map((c) => ({
  name: c.name,
  width: c.width,
  height: c.height ?? 0,
}));
const FRAMES = 3;

type Report = {
  findings: { ruleId: string; selector: string; observed: string }[];
  unverified: { ruleId: string }[];
};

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
const scratch: string[] = [];
beforeAll(async () => {
  browser = await launch();
});
afterAll(async () => {
  await browser?.close();
  for (const folder of scratch) rmSync(folder, { recursive: true, force: true });
});

/** What the page shows at a window size (and fragment): the check's report, the sections on show and the headlines. */
async function look(page: string, size: { width: number; height: number }, fragment = '') {
  const tab = await browser.newPage({ viewport: size });
  try {
    await tab.goto(pathToFileURL(page).href + fragment);
    const report = (await tab.evaluate(CHECK)) as Report;
    const shown = await tab.$$eval('section', (sections) =>
      sections
        .filter((s) => getComputedStyle(s).display !== 'none')
        .map((s) => {
          const box = s.getBoundingClientRect();
          return {
            canvas: s.getAttribute('data-canvas'),
            id: s.getAttribute('id'),
            width: box.width,
            height: box.height,
            headlines: s.querySelectorAll('[data-headline]').length,
            fixed: [...s.querySelectorAll('.school, .count')].map((e) => e.textContent ?? ''),
          };
        }),
    );
    return { report, shown };
  } finally {
    await tab.close();
  }
}

/** Runs the plugin's export script with one shot per canvas or frame; returns each PNG's file and pixel size. */
function exportShots(page: string, shots: { name: string; arg: string }[]) {
  const out = mkdtempSync(path.join(os.tmpdir(), 'swash-social-'));
  scratch.push(out);
  const written = JSON.parse(
    execFileSync(
      process.execPath,
      [
        EXPORT,
        page,
        '--out',
        out,
        '--name',
        'image',
        '--scale',
        '1',
        ...shots.flatMap((s) => ['--shot', s.arg]),
      ],
      { encoding: 'utf8' },
    ),
  ) as { png: string }[];
  return written.map((w) => {
    const bytes = readFileSync(w.png);
    return { file: w.png, bytes, width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
  });
}

const found = (report: Report) =>
  report.findings.map((f) => `${f.ruleId} ${f.selector} ${f.observed}`);

describeFeature(feature, ({ Scenario }) => {
  Scenario('builds-social-images-at-each-size', ({ Given, When, And, Then }) => {
    const page = path.join(RUNS, 'announcement/design/work/late-thursdays/index.html');
    let looks: Awaited<ReturnType<typeof look>>[] = [];
    let images: ReturnType<typeof exportShots> = [];
    Given('the committed output of one real design-social-image run', () => {
      expect(existsSync(page)).toBe(true);
      expect(CANVASES.map((c) => c.name)).toEqual(['square', 'portrait', 'story', 'link-preview']);
    });
    When('it is checked', async () => {
      looks = [];
      for (const canvas of CANVASES) looks.push(await look(page, canvas));
    });
    And('it is exported', () => {
      images = exportShots(
        page,
        CANVASES.map((c) => ({ name: c.name, arg: `${c.name}=${c.width}x${c.height}` })),
      );
    });
    Then(
      'there is a PNG for each canvas the medium names, at its exact size, and the headline passes at thumbnail size',
      () => {
        for (const [i, canvas] of CANVASES.entries()) {
          const seen = looks[i]!;
          // The check holds the exact size with no spill, contrast and the headline at thumbnail size, at each canvas.
          expect(found(seen.report), canvas.name).toEqual([]);
          // It had a headline to judge: one section shows, it is the canvas, and its headline is marked.
          expect(seen.shown, canvas.name).toHaveLength(1);
          expect(seen.shown[0], canvas.name).toMatchObject({
            canvas: canvas.name,
            width: canvas.width,
            height: canvas.height,
            headlines: 1,
          });
          expect(
            seen.report.unverified.filter((u) => u.ruleId === 'thumbnail-text-minimum'),
          ).toEqual([]);
          expect({ width: images[i]!.width, height: images[i]!.height }, canvas.name).toEqual({
            width: canvas.width,
            height: canvas.height,
          });
        }
        expect(images).toHaveLength(CANVASES.length);
      },
    );
  });

  Scenario('builds-a-carousel-that-reads-as-a-set', ({ Given, When, And, Then }) => {
    const page = path.join(RUNS, 'carousel/design/work/catch-up-carousel/index.html');
    const portrait = CANVASES.find((c) => c.name === 'portrait')!;
    let looks: Awaited<ReturnType<typeof look>>[] = [];
    let images: ReturnType<typeof exportShots> = [];
    Given(
      'the committed output of one real design-social-image run for a three-frame carousel',
      () => {
        expect(existsSync(page)).toBe(true);
        expect(portrait.width).toBe(1080);
      },
    );
    When('it is checked', async () => {
      looks = [];
      for (let i = 1; i <= FRAMES; i++) looks.push(await look(page, portrait, `#frame-${i}`));
    });
    And('it is exported', () => {
      images = exportShots(
        page,
        Array.from({ length: FRAMES }, (_, i) => ({
          name: `frame-${i + 1}`,
          arg: `frame-${i + 1}=${portrait.width}x${portrait.height}#frame-${i + 1}`,
        })),
      );
    });
    Then(
      "there is a PNG for each frame at its exact size, each frame's headline passes at thumbnail size, and the frames share the fixed parts and differ in the rest",
      () => {
        expect(images).toHaveLength(FRAMES);
        for (const [i, seen] of looks.entries()) {
          expect(found(seen.report), `frame ${i + 1}`).toEqual([]);
          expect(seen.shown, `frame ${i + 1}`).toHaveLength(1);
          expect(seen.shown[0], `frame ${i + 1}`).toMatchObject({
            id: `frame-${i + 1}`,
            width: portrait.width,
            height: portrait.height,
            headlines: 1,
          });
          expect(
            seen.report.unverified.filter((u) => u.ruleId === 'thumbnail-text-minimum'),
          ).toEqual([]);
          expect({ width: images[i]!.width, height: images[i]!.height }).toEqual({
            width: portrait.width,
            height: portrait.height,
          });
        }
        // The school's name is fixed and the frame count counts the frames; the images themselves all differ.
        expect(new Set(looks.map((l) => l.shown[0]!.fixed[0])).size).toBe(1);
        expect(looks.map((l) => l.shown[0]!.fixed[1])).toEqual(
          Array.from({ length: FRAMES }, (_, i) => `${i + 1} / ${FRAMES}`),
        );
        expect(new Set(images.map((i) => i.bytes.toString('base64'))).size).toBe(FRAMES);
      },
    );
  });
});

test('a --shot reads a name, a size and an optional fragment, and refuses anything else', () => {
  expect(parseShot('square=1080x1080')).toEqual({ name: 'square', width: 1080, height: 1080 });
  expect(parseShot('frame-2=1080x1350#frame-2')).toEqual({
    name: 'frame-2',
    width: 1080,
    height: 1350,
    fragment: 'frame-2',
  });
  expect(() => parseShot('square=1080')).toThrow(/--shot reads name=<width>x<height>/);
});
