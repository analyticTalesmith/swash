import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { designCheckScript } from '../design-check-script';
import { describeFeature, loadFeature } from '@amiceli/vitest-cucumber';
import { chromium, type Browser } from 'playwright-core';
import { afterAll, beforeAll, expect } from 'vitest';

const REPO = path.resolve(import.meta.dirname, '../../..');
const feature = await loadFeature(path.join(REPO, 'specs/features/design-in-stages.feature'));
const SCRIPT = designCheckScript();
const LOCAL = path.join(REPO, 'plugin/dist/swash-local.js');

// The output of one real run of the stage skills (2026-12-12 and 2026-12-13): the brief "a
// front-of-house web app for a 40-cover neighbourhood restaurant", run in a copy of examples/sample-app. The
// design folder whole, and the files the build and the revision wrote in the project.
const RUN = path.join(REPO, 'plugin/test/fixtures/design-stages/larder-lane');
const DESIGN = path.join(RUN, 'design');
// The web-app medium's canvases (phone, tablet, laptop, desktop), and 375 for the narrowest phone in common use.
const WIDTHS = [375, 390, 834, 1280, 1440];

type Manifest = { id: string; stage: string; medium: string; aesthetic?: string };
type Finding = { ruleId: string; selector: string; message: string };

const artifacts = () =>
  readdirSync(path.join(DESIGN, 'work'), { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => path.join(DESIGN, 'work', entry.name))
    .filter((folder) => existsSync(path.join(folder, 'manifest.json')));

/** Every colour written as a hex code in a page, as its red, green and blue channels. */
const hexColours = (html: string) =>
  [...html.matchAll(/#([0-9a-f]{6}|[0-9a-f]{3})\b/gi)].map(([, hex]) => {
    const full = hex.length === 3 ? [...hex].map((c) => c + c).join('') : hex;
    return [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16));
  });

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

describeFeature(
  feature,
  ({ Scenario }) => {
    Scenario('runs-each-stage-from-the-brief', ({ Given, When, Then, And }) => {
      let manifests: (Manifest & { folder: string })[] = [];
      Given('the committed design folder of one real run of the stages on a web app', () => {
        expect(existsSync(path.join(DESIGN, 'brand/brief.md')), 'design/brand/brief.md').toBe(true);
        expect(readFileSync(path.join(DESIGN, 'brand/brief.md'), 'utf8')).toMatch(
          /^media: \[web-app\]$/m,
        );
      });
      When('it is checked', () => {
        // The next stage reads design/ through the tools: the folder must validate as a whole.
        execFileSync(
          process.execPath,
          [LOCAL, 'validate-design', '--input', '{"paths":["design"]}'],
          {
            cwd: RUN,
            stdio: 'pipe',
          },
        );
        manifests = artifacts().map((folder) => ({
          folder,
          ...(JSON.parse(readFileSync(path.join(folder, 'manifest.json'), 'utf8')) as Manifest),
        }));
      });
      Then(
        'it holds a brief, a brand kit, two or three greybox layouts and two or three directions, a built page and one revision with its feedback note',
        () => {
          const byStage = (stage: string) => manifests.filter((m) => m.stage === stage);
          expect(byStage('brand-kit')).toHaveLength(1);
          const kit = byStage('brand-kit')[0]!;
          expect(readdirSync(path.join(kit.folder, 'tokens'))).toContain('color.json');

          const layouts = byStage('layout');
          expect(layouts.length).toBeGreaterThanOrEqual(2);
          expect(layouts.length).toBeLessThanOrEqual(3);
          for (const layout of layouts) {
            // A greybox is structure only: every colour it writes is a grey.
            const html = readFileSync(path.join(layout.folder, 'index.html'), 'utf8');
            for (const [r, g, b] of hexColours(html)) expect([r, g], layout.id).toEqual([b, b]);
            expect(existsSync(path.join(layout.folder, 'tree.yaml')), layout.id).toBe(true);
          }

          const directions = byStage('direction');
          expect(directions.length).toBeGreaterThanOrEqual(2);
          expect(directions.length).toBeLessThanOrEqual(3);
          // Each direction draws a different aesthetic, and each states why its colours are what they are.
          expect(new Set(directions.map((d) => d.aesthetic)).size).toBe(directions.length);
          for (const direction of directions) {
            const html = readFileSync(path.join(direction.folder, 'index.html'), 'utf8');
            expect(html, direction.id).toMatch(/Colour reason: \S/);
          }
          // The person's picks are on record as decision notes, named in the chosen manifests.
          const decisions = readdirSync(path.join(DESIGN, 'decisions'));
          for (const chosen of manifests.filter((m) => 'decision' in m)) {
            expect(decisions).toContain(
              `${(chosen as Manifest & { decision: string }).decision}.md`,
            );
          }
          expect(layouts.filter((m) => 'decision' in m)).toHaveLength(1);
          expect(directions.filter((m) => 'decision' in m)).toHaveLength(1);

          // The built page, in the project's stack, naming the direction it was built from.
          const pages = readdirSync(path.join(RUN, 'src/pages'));
          expect(pages).toHaveLength(1);
          const page = readFileSync(path.join(RUN, 'src/pages', pages[0]!), 'utf8');
          const chosenDirection = directions.find((d) => 'decision' in d)!;
          expect(page).toContain(chosenDirection.id);

          // One revision: a feedback note with the person's words, what changed, and the page as it was before.
          const notes = readdirSync(path.join(DESIGN, 'feedback')).filter((f) => f.endsWith('.md'));
          expect(notes).toHaveLength(1);
          const note = readFileSync(path.join(DESIGN, 'feedback', notes[0]!), 'utf8');
          expect(note).toMatch(/^status: (changed|accepted)$/m);
          expect(note).toMatch(/## Note\n\n\S/);
          expect(note).toMatch(/## Change\n\n\S/);
          const before = notes[0]!.replace(/\.md$/, '.before.html');
          expect(existsSync(path.join(DESIGN, 'feedback', before)), before).toBe(true);
          // The note's target is marked in the built page.
          const target = note.match(/data-swash-id="([a-z0-9-]+)"/)?.[1];
          expect(target).toBeDefined();
          expect(page).toContain(`data-swash-id="${target}"`);
        },
      );
      And('each HTML artifact passes the design check', async () => {
        const findings: string[] = [];
        for (const { folder, id } of manifests) {
          const page = await browser.newPage();
          try {
            await page.goto(pathToFileURL(path.join(folder, 'index.html')).href);
            for (const width of WIDTHS) {
              await page.setViewportSize({ width, height: 800 });
              const report = (await page.evaluate(SCRIPT)) as { findings: Finding[] };
              findings.push(
                ...report.findings.map((f) => `${id} at ${width}: ${f.ruleId} ${f.selector}`),
              );
            }
          } finally {
            await page.close();
          }
        }
        expect(manifests.length).toBeGreaterThan(0);
        expect(findings).toEqual([]);
      });
    });
  },
  // The other scenarios read the skills, with no browser: design-in-stages.test.ts. The split is by this
  // scenario's story tag, so any later @C.2 scenario in the feature lands here and fails as unimplemented.
  { includeTags: ['C.2'] },
);
