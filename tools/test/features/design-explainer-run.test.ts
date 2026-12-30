import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { designCheckScript } from '../design-check-script';
import { describeFeature, loadFeature } from '@amiceli/vitest-cucumber';
import { chromium, type Browser } from 'playwright-core';
import { afterAll, beforeAll, expect } from 'vitest';
import { shippedCorpus } from '@swash/knowledge';
// @ts-expect-error The plugin's script is plain JavaScript with no types; it is read as the plugin ships it.
import { valuelessAttribute } from '../../../plugin/scripts/export-image.mjs';

const REPO = path.resolve(import.meta.dirname, '../../..');
const feature = await loadFeature(
  path.join(REPO, 'specs/features/design-an-explainer-image.feature'),
);
const CHECK = designCheckScript();
const EXPORT = path.join(REPO, 'plugin/scripts/export-image.mjs');
const FIXTURES = path.join(REPO, 'plugin/test/fixtures/design-explainer');
const SCALE = 2;

// The output of two real runs of the design-explainer skill (2026-12-13): a
// one-image infographic from a small data set, and a system diagram, each a page of one SVG per canvas. Their tightest
// labels were given room on 2026-12-28, so they also fit in Arial on a computer without their first fonts.
const medium = shippedCorpus().find((e) => e.kind === 'medium' && e.id === 'explainer-image');
const CANVASES = medium?.canvases ?? [];

type Finding = { ruleId: string; selector: string; observed: string };
type Data = { rows: { id: string; value: number }[]; encodes?: string };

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

/** The design check's findings on a run's page at each canvas of the medium. */
async function check(page: string): Promise<string[]> {
  const tab = await browser.newPage();
  const found: string[] = [];
  try {
    await tab.goto(pathToFileURL(page).href);
    for (const { name, width, height } of CANVASES) {
      await tab.setViewportSize({ width, height: height ?? 900 });
      const report = (await tab.evaluate(CHECK)) as { findings: Finding[] };
      found.push(...report.findings.map((f) => `${name}: ${f.ruleId} ${f.selector} ${f.observed}`));
    }
  } finally {
    await tab.close();
  }
  return found;
}

/** Runs the plugin's export script on a page and returns the files it wrote, with their sizes. */
function exportImages(page: string) {
  const out = mkdtempSync(path.join(tmpdir(), 'swash-explainer-'));
  scratch.push(out);
  const written = JSON.parse(
    execFileSync(
      process.execPath,
      [EXPORT, page, '--out', out, '--name', 'image', '--scale', String(SCALE)],
      {
        encoding: 'utf8',
      },
    ),
  ) as { svg: string; png: string; width: number; height: number }[];
  return written.map((w) => {
    const png = readFileSync(w.png);
    return {
      ...w,
      pngSize: { width: png.readUInt32BE(16), height: png.readUInt32BE(20) },
      svgText: readFileSync(w.svg, 'utf8'),
    };
  });
}

describeFeature(feature, ({ Scenario }) => {
  Scenario('builds-an-explainer-image-true-to-its-data', ({ Given, When, And, Then }) => {
    const run = path.join(FIXTURES, 'infographic');
    const page = path.join(run, 'design/work/waste-routes/index.html');
    let findings: string[] = [];
    let images: ReturnType<typeof exportImages> = [];
    Given(
      'the committed output of one real design-explainer run for an infographic from a data set',
      () => {
        expect(existsSync(page)).toBe(true);
        expect(CANVASES.map((c) => c.name)).toEqual(['landscape', 'square', 'tall']);
        expect(CANVASES.every((c) => c.fixed && c.height)).toBe(true);
      },
    );
    When('it is checked', async () => {
      findings = await check(page);
    });
    And('it is exported', () => {
      images = exportImages(page);
    });
    Then(
      'every key entry matches a mark, no labels collide, each plotted value matches the data, and a PNG and an SVG are exported',
      () => {
        // The check holds the figure rules (key, labels, connectors, values) and the page rules at each canvas.
        expect(findings).toEqual([]);
        // The figure is tagged, so the rules had something to judge: a mark per row, a label per value.
        const html = readFileSync(page, 'utf8');
        const rows = (JSON.parse(readFileSync(path.join(run, 'data.json'), 'utf8')) as Data).rows;
        expect(html.match(/data-datum="/g)).toHaveLength(rows.length * CANVASES.length);
        expect(html.match(/class="v" data-label-for="/g)).toHaveLength(
          rows.length * CANVASES.length,
        );
        // The data the figure carries is the data it was given, row for row, at every canvas.
        const given = JSON.parse(readFileSync(path.join(run, 'data.json'), 'utf8')) as Data;
        expect(images).toHaveLength(CANVASES.length);
        for (const image of images) {
          const carried = /<metadata[^>]*>([\s\S]*?)<\/metadata>/.exec(image.svgText)?.[1];
          expect((JSON.parse(carried ?? '{}') as Data).rows).toEqual(given.rows);
        }
        // Each canvas is exported as an SVG that is valid XML and a PNG at the canvas's size, drawn at 2x.
        for (const [i, canvas] of CANVASES.entries()) {
          const image = images[i]!;
          expect(image.svg).toMatch(/image-.+\.svg$/);
          expect(valuelessAttribute(image.svgText)).toBeUndefined();
          expect({ width: image.width, height: image.height }).toEqual({
            width: canvas.width,
            height: canvas.height,
          });
          expect(image.pngSize).toEqual({
            width: canvas.width * SCALE,
            height: canvas.height! * SCALE,
          });
        }
      },
    );
  });

  Scenario(
    'builds-an-explainer-diagram-whose-key-and-connectors-are-true',
    ({ Given, When, And, Then }) => {
      const page = path.join(FIXTURES, 'diagram/design/work/webhook-retries/index.html');
      let findings: string[] = [];
      let images: ReturnType<typeof exportImages> = [];
      Given('the committed output of one real design-explainer run for a system diagram', () => {
        expect(existsSync(page)).toBe(true);
      });
      When('it is checked', async () => {
        findings = await check(page);
      });
      And('it is exported', () => {
        images = exportImages(page);
      });
      Then(
        'every key entry matches a mark, no label collides, no connector crosses a box, and a PNG and an SVG are exported at each canvas',
        () => {
          expect(findings).toEqual([]);
          const html = readFileSync(page, 'utf8');
          // The diagram has what the rules judge: a key with an entry per line style, and joined boxes.
          expect(html.match(/data-key="/g)).toHaveLength(2 * CANVASES.length);
          expect(html.match(/data-connector=""/g)).toHaveLength(6 * CANVASES.length);
          expect(html.match(/data-node="/g)).toHaveLength(7 * CANVASES.length);
          expect(html.match(/data-label-for="/g)!.length).toBeGreaterThan(0);
          expect(images.map((i) => i.pngSize)).toEqual(
            CANVASES.map((c) => ({ width: c.width * SCALE, height: c.height! * SCALE })),
          );
        },
      );
    },
  );
});
