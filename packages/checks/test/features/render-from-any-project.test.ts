// Card installed-run-fixes: rendering takes a project's own Playwright first, and the check's answer carries
// the page script as a file, not inline. The browser case with the plugin's own playwright-core is in
// tools/test/features/clean-install.test.ts, which renders from an installed copy of the plugin.
import { existsSync, readFileSync, symlinkSync } from 'node:fs';
import path from 'node:path';
import { describeFeature, loadFeature } from '@amiceli/vitest-cucumber';
import { afterEach, expect, test } from 'vitest';
import { loadShippedRules } from '@swash/design';
import { saveScript } from '../../src/render/plan';
import { renderWithPlaywright } from '../../src/render/playwright';
import type { ScriptedPlan } from '../../src/schemas/renderPlan';
import type { Verdict } from '../../src/schemas/verdict';
import { check, makeProject, openProject, REPO } from '../support';

const feature = await loadFeature(
  path.join(REPO, 'specs/features/render-from-any-project.feature'),
);
const rules = await loadShippedRules();
// A typical design folder: seven pieces of work, six of them pages.
const FIXTURE = path.join(REPO, 'packages/surfaces/test/fixtures/web-landing');
const ANSWER_LIMIT = 20_000;

const plan: ScriptedPlan = {
  version: 1,
  script: '',
  scriptFile: '',
  rules: ['text-contrast-minimum'],
  pages: [
    {
      page: 'index.html',
      widths: [390],
      canvases: [{ width: 390, height: 900 }],
      planId: 'p',
      run: 'run()',
    },
  ],
};

/** A project whose node_modules holds a stand-in `playwright` that launches no browser, or fails to launch one. */
function projectWithPlaywright(launch: 'renders' | 'fails'): string {
  const browser = `{
    newPage: async () => ({
      goto: async () => {}, close: async () => {}, setViewportSize: async () => {},
      evaluate: async () => ({ renderedBy: 'the project' }),
    }),
    close: async () => {},
  }`;
  return makeProject({
    'index.html': '<p>A page</p>',
    'node_modules/playwright/package.json': '{ "name": "playwright", "main": "index.js" }',
    'node_modules/playwright/index.js': `exports.chromium = { launch: async () => ${
      launch === 'renders' ? `(${browser})` : "{ throw new Error('no browser') }"
    } };`,
  });
}

describeFeature(feature, ({ Scenario }) => {
  Scenario('prefers-the-projects-own-playwright', ({ Given, When, Then }) => {
    let root = '';
    let evidence: unknown[] = [];
    Given('a project that has its own playwright installed', () => {
      root = projectWithPlaywright('renders');
    });
    When('verify renders a page', async () => {
      evidence = await renderWithPlaywright(root, plan);
    });
    Then("it renders with the project's playwright", () => {
      expect(evidence).toEqual([{ renderedBy: 'the project' }]);
    });
  });

  Scenario('returns-a-render-plan-without-the-page-script', ({ Given, When, Then }) => {
    let verdict: Verdict;
    Given('a design folder with HTML artifacts and rules that need a render', () => {
      expect(existsSync(path.join(FIXTURE, 'design/work/direction-japandi/index.html'))).toBe(true);
    });
    When('check runs', async () => {
      verdict = await check(
        { paths: ['design/work'] },
        { files: await openProject(FIXTURE), rules, media: [] },
      );
    });
    Then(
      'the render plan names the pages, widths and rules and the path of the script file, the answer holds no inline script, and its size stays under 20 KB',
      () => {
        // Measured as the local server sends it: the verdict as compact JSON.
        const answer = JSON.stringify(verdict);
        expect(Buffer.byteLength(answer), 'the answer in bytes').toBeLessThan(ANSWER_LIMIT);
        expect(answer).not.toContain('"script"');
        const renderPlan = verdict.renderPlan;
        expect(renderPlan?.pages.map((p) => p.page)).toContain(
          'design/work/direction-japandi/index.html',
        );
        expect(renderPlan?.pages.every((p) => p.widths.length > 0)).toBe(true);
        expect(renderPlan?.rules).toEqual(verdict.coverage.needsRender);
        expect(readFileSync(renderPlan?.scriptFile ?? '', 'utf8')).toContain(
          'window.__swash.configure(',
        );
      },
    );
  });

  Scenario('says-what-to-install-when-no-browser-is-found', ({ Given, When, Then }) => {
    let root = '';
    let error: unknown;
    Given('no Chromium, Edge or Chrome on the machine', () => {
      root = projectWithPlaywright('fails');
    });
    When('verify tries to render a page', async () => {
      error = await renderWithPlaywright(root, plan).catch((e: unknown) => e);
    });
    Then('it says to install Edge or Chrome, and that the project needs nothing added', () => {
      expect(String(error)).toContain('install Microsoft Edge or Google Chrome');
      expect(String(error)).toContain('the project needs nothing added');
    });
  });
});

const temp = { TMPDIR: process.env.TMPDIR, TEMP: process.env.TEMP, TMP: process.env.TMP };
afterEach(() => {
  for (const [name, value] of Object.entries(temp))
    if (value === undefined) delete process.env[name];
    else process.env[name] = value;
});

test('refuses a script folder that is a link planted in the temporary folder', async () => {
  const shared = makeProject();
  const elsewhere = makeProject();
  Object.assign(process.env, { TMPDIR: shared, TEMP: shared, TMP: shared });
  symlinkSync(
    elsewhere,
    path.join(shared, `swash-render-${process.getuid?.() ?? 'user'}`),
    'junction',
  );
  await expect(saveScript('script')).rejects.toThrow('it is not a folder');
});

test('names a script file by its content', async () => {
  const shared = makeProject();
  Object.assign(process.env, { TMPDIR: shared, TEMP: shared, TMP: shared });
  const file = await saveScript('one');
  expect(await saveScript('one')).toBe(file);
  expect(readFileSync(file, 'utf8')).toBe('one');
  expect(await saveScript('two')).not.toBe(file);
});
