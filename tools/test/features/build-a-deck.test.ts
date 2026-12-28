import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { designCheckScript } from '../design-check-script';
import { describeFeature, loadFeature } from '@amiceli/vitest-cucumber';
import { chromium, type Browser } from 'playwright-core';
import { afterAll, beforeAll, expect } from 'vitest';
import { parse } from 'yaml';

const REPO = path.resolve(import.meta.dirname, '../../..');
const feature = await loadFeature(path.join(REPO, 'specs/features/build-a-deck.feature'));
const SCRIPT = designCheckScript();
const EXPORT = path.join(REPO, 'plugin/scripts/export-deck.mjs');
// The output of two real design-deck runs (2026-12-13): a pitch for a talk and a report
// read alone, each a design folder in a scratch project.
const RUNS = path.join(REPO, 'plugin/test/fixtures/design-deck');
const CANVAS = { width: 1920, height: 1080 };

type Node = { id: string; goal: string; order?: string; children?: Node[] };
type Finding = { ruleId: string; selector: string; message: string };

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
  scratch = mkdtempSync(path.join(os.tmpdir(), 'swash-deck-'));
});
afterAll(async () => {
  await browser?.close();
  if (scratch) rmSync(scratch, { recursive: true, force: true });
});

/** The pages of a PDF: its page objects, not its page tree. */
const pdfPages = (file: string) =>
  (readFileSync(file, 'latin1').match(/\/Type\s*\/Page(?![a-z])/g) ?? []).length;

/** Checks one run's deck the way the scenarios say, and returns what a scenario asserts on. */
function deckOf(run: string) {
  const design = path.join(RUNS, run, 'design');
  const work = path.join(design, 'work');
  expect(existsSync(work), `${run}: design/work`).toBe(true);
  const folders = readdirSync(work, { withFileTypes: true }).filter((e) => e.isDirectory());
  expect(folders, `${run}: one deck`).toHaveLength(1);
  const folder = path.join(work, folders[0]!.name);
  return {
    folder,
    html: path.join(folder, 'index.html'),
    manifest: JSON.parse(readFileSync(path.join(folder, 'manifest.json'), 'utf8')) as {
      medium: string;
      canvas: string;
      stage: string;
    },
    tree: parse(readFileSync(path.join(folder, 'tree.yaml'), 'utf8')) as Node,
  };
}

type Steps = {
  Given(text: string, fn: () => void): void;
  When(text: string, fn: () => void | Promise<void>): void;
  Then(text: string, fn: () => void): void;
};

function scenario(run: string, reading: 'talk' | 'alone', given: string) {
  return ({ Given, When, Then }: Steps) => {
    let deck: ReturnType<typeof deckOf>;
    let slides: { id: string | null; width: number; height: number }[] = [];
    let findings: string[] = [];
    let pdf = '';
    Given(given, () => {
      deck = deckOf(run);
      expect(deck.manifest).toMatchObject({ stage: 'build', medium: 'deck', canvas: 'slide' });
    });
    When('it is checked', async () => {
      const page = await browser.newPage({ viewport: CANVAS });
      try {
        await page.goto(pathToFileURL(deck.html).href);
        slides = await page.$$eval('section[data-swash-id]', (sections) =>
          sections.map((s) => {
            const box = s.getBoundingClientRect();
            return { id: s.getAttribute('data-swash-id'), width: box.width, height: box.height };
          }),
        );
        expect(await page.getAttribute('html', 'data-reading')).toBe(reading);
        const report = (await page.evaluate(SCRIPT)) as { findings: Finding[] };
        findings = report.findings.map((f) => `${f.ruleId} ${f.selector}`);
      } finally {
        await page.close();
      }
      pdf = path.join(scratch, `${run}.pdf`);
      execFileSync(process.execPath, [EXPORT, deck.html, pdf], { stdio: 'pipe' });
    });
    Then(
      "each slide is 1920 by 1080 with nothing spilling, the arc names each slide's job, and a PDF holds one page per slide",
      () => {
        expect(slides.length).toBeGreaterThan(0);
        for (const slide of slides) expect(slide, String(slide.id)).toMatchObject(CANVAS);
        // Nothing spills, and nothing else is found: the check holds the slide size, contrast and, for a talk,
        // its text floor.
        expect(findings).toEqual([]);
        // The arc is the goal tree: an ordered root whose children are the slides, in order, each with its job.
        expect(deck.tree.order).toBe('ordered');
        const jobs = deck.tree.children ?? [];
        expect(jobs.map((n) => n.id)).toEqual(slides.map((s) => s.id));
        for (const job of jobs) expect(job.goal, job.id).toMatch(/\S/);
        expect(pdfPages(pdf)).toBe(slides.length);
      },
    );
  };
}

describeFeature(feature, ({ Scenario }) => {
  Scenario(
    'builds-a-deck-with-an-arc',
    scenario('pitch', 'talk', 'the committed output of one real design-deck run for a pitch deck'),
  );
  Scenario(
    'builds-a-report-deck-to-read-alone',
    scenario(
      'report',
      'alone',
      'the committed output of one real design-deck run for a report deck to be read alone',
    ),
  );
});
