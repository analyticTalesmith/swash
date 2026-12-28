// Light and dark mode: the project tool's Tailwind output, a page in a real browser
// following the system setting, the switch the design-build skill carries, and the rendered checks in each mode.
// Scenarios 3 and 4 run the committed pieces the skill hands a builder (plugin/skills/design-build/mode/); that a
// session follows the skill is checked by hand at review, as build-a-page.feature says for its run.
import { spawnSync } from 'node:child_process';
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
  existsSync,
} from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { describeFeature, loadFeature } from '@amiceli/vitest-cucumber';
import { checkTool, verifyTool, type Verdict } from '@swash/checks';
import { projectTool } from '@swash/system';
import { chromium, type Browser } from 'playwright-core';
import { afterAll, beforeAll, expect } from 'vitest';

const REPO = path.resolve(import.meta.dirname, '../../..');
const feature = await loadFeature(path.join(REPO, 'specs/features/light-and-dark.feature'));
const MODE = path.join(REPO, 'plugin/skills/design-build/mode');
const require = createRequire(import.meta.url);

const made: string[] = [];
afterAll(() => {
  for (const folder of made.splice(0)) rmSync(folder, { recursive: true, force: true });
});

const srgb = (n: number) => ({ colorSpace: 'srgb', components: [n, n, n] });
/** Light and dark palettes: the main theme is light, and the dark theme overrides the ground and the text. */
function tokens(
  light: { background: number; muted: number },
  dark: { background: number; muted: number },
) {
  const colours = (p: { background: number; muted: number }) => ({
    color: {
      $type: 'color',
      background: { $value: srgb(p.background) },
      muted: { $value: srgb(p.muted) },
    },
  });
  return {
    'design/tokens/color.json': JSON.stringify(colours(light)),
    'design/tokens/themes/dark/color.json': JSON.stringify(colours(dark)),
  };
}

function makeProject(files: Record<string, string>): string {
  const root = mkdtempSync(path.join(tmpdir(), 'swash-mode-'));
  made.push(root);
  for (const [file, text] of Object.entries(files)) {
    mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
    writeFileSync(path.join(root, file), text);
  }
  return root;
}

async function project(root: string) {
  const input = projectTool.input.parse({});
  return projectTool.run(input as never, root);
}

const read = (root: string, file: string) => readFileSync(path.join(root, file), 'utf8');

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

const PAGE_STYLE =
  '<style>body { background: var(--color-background); color: var(--color-muted) }</style>';
const link = '<link rel="stylesheet" href="design/css/index.css">';

describeFeature(feature, ({ Scenario }) => {
  Scenario('makes-the-dark-variant-follow-the-theme-switch', ({ Given, When, Then }) => {
    let root = '';
    Given('a design folder with light and dark colour tokens and Tailwind v4', () => {
      root = makeProject({
        'design/swash.json': JSON.stringify({ orgPrefix: 'ex', maps: ['tailwind'] }),
        ...tokens({ background: 1, muted: 0.3 }, { background: 0.1, muted: 0.8 }),
      });
    });
    When('the project tool runs', async () => {
      await project(root);
    });
    Then("the Tailwind CSS declares a dark variant on the dark theme's selector", async () => {
      const css = read(root, 'design/css/tailwind.css');
      expect(css).toContain('@custom-variant dark');
      expect(css).toContain('[data-theme="dark"]');
      // Without a data-theme the system setting decides, as it does for the tokens.
      expect(css).toContain('prefers-color-scheme: dark');
      const theme = read(root, 'design/css/theme-dark.css');
      expect(theme).toContain('[data-theme="dark"]');
      // Compiled by Tailwind v4 itself, over its own default theme: the variant follows the switch and the
      // system setting, and only the brand's colours exist.
      const { compile } = await import('tailwindcss');
      const tailwind = await compile(
        `@import "tailwindcss/theme.css" layer(theme);\n${css}\n@tailwind utilities;`,
        {
          base: root,
          loadStylesheet: async (id: string) => ({
            path: id,
            base: root,
            content: readFileSync(require.resolve(id), 'utf8'),
          }),
        },
      );
      const out = tailwind.build(['bg-background', 'dark:text-muted', 'bg-red-500', 'p-4']);
      expect(out).toContain('.dark\\:text-muted:where([data-theme="dark"]');
      expect(out).toMatch(
        /@media \(prefers-color-scheme: dark\) \{\s*\.dark\\:text-muted:where\(:root:not\(\[data-theme\]\)/,
      );
      expect(out).toContain('.bg-background');
      expect(out).not.toContain('bg-red-500');
      // Tailwind's other defaults stay.
      expect(out).toContain('.p-4');
    });
  });

  Scenario('writes-a-tailwind-v3-config', ({ Given, When, Then }) => {
    let root = '';
    Given('settings that name Tailwind v3', () => {
      root = makeProject({
        'design/swash.json': JSON.stringify({
          orgPrefix: 'ex',
          maps: ['tailwind'],
          tailwindVersion: 3,
        }),
        ...tokens({ background: 1, muted: 0.3 }, { background: 0.1, muted: 0.8 }),
      });
    });
    When('the project tool runs', async () => {
      await project(root);
    });
    Then(
      'design/maps/tailwind.config.js maps each colour to its variable and sets the dark mode selector',
      async () => {
        const file = path.join(root, 'design/maps/tailwind.config.js');
        const config = require(file) as {
          darkMode: unknown;
          theme: { colors: Record<string, string> };
        };
        expect(config.theme.colors).toEqual({
          background: 'var(--ex-color-background)',
          muted: 'var(--ex-color-muted)',
        });
        // The generated-files check knows the config: current when untouched, stale once edited by hand.
        const checkInput = checkTool().input.parse({});
        const stale = async () =>
          ((await checkTool().run(checkInput, root)) as Verdict).findings.filter(
            (f) => f.ruleId === 'generated-files-current',
          );
        expect(await stale()).toEqual([]);
        writeFileSync(file, `${readFileSync(file, 'utf8')}// edited\n`);
        expect((await stale()).length).toBeGreaterThan(0);
        await project(root);
        // Tailwind v3 has no `@theme`, so the v4 file is not written for it.
        expect(existsSync(path.join(root, 'design/css/tailwind.css'))).toBe(false);
        // The config loads in Tailwind v3 and its utilities and dark variant come out as the tokens.
        const postcss = require('postcss') as typeof import('postcss').default;
        const tailwind = require('tailwindcss-v3') as (options: object) => import('postcss').Plugin;
        const out = await postcss([
          tailwind({
            ...config,
            content: [{ raw: '<p class="bg-background bg-red-500 dark:text-muted">x</p>' }],
          }),
        ]).process('@tailwind utilities;', { from: undefined });
        expect(out.css).toContain('background-color: var(--ex-color-background)');
        expect(out.css).not.toContain('bg-red-500');
        expect(out.css).toContain('.dark\\:text-muted:where([data-theme="dark"]');
        expect(out.css).toMatch(
          /@media \(prefers-color-scheme: dark\) \{\s*\.dark\\:text-muted:where\(:root:not\(\[data-theme\]\)/,
        );
      },
    );
  });

  Scenario('follows-the-system-setting-without-a-switch', ({ Given, When, Then }) => {
    let root = '';
    let seen: { background: string; expected: string; switches: number } | undefined;
    Given(
      'a web app built from a system with light and dark palettes and no request for a switch',
      async () => {
        root = makeProject({
          'design/swash.json': JSON.stringify({}),
          ...tokens({ background: 1, muted: 0.3 }, { background: 0.1, muted: 0.8 }),
          'index.html': `${link}${PAGE_STYLE}<p>Hello</p>`,
        });
        await project(root);
      },
    );
    When('it loads with the system set to dark', async () => {
      const page = await browser.newPage({ colorScheme: 'dark' });
      try {
        await page.goto(pathToFileURL(path.join(root, 'index.html')).href);
        seen = await page.evaluate(() => {
          const probe = document.createElement('div');
          probe.style.background = 'color(srgb 0.1 0.1 0.1)';
          document.body.append(probe);
          return {
            background: getComputedStyle(document.body).backgroundColor,
            expected: getComputedStyle(probe).backgroundColor,
            switches: document.querySelectorAll('[data-theme-switch]').length,
          };
        });
      } finally {
        await page.close();
      }
    });
    Then("it shows the system's dark colour tokens and has no mode switch", () => {
      expect(seen?.background).toBe(seen?.expected);
      expect(seen?.switches).toBe(0);
    });
  });

  Scenario('adds-a-switch-when-asked', ({ Given, When, Then }) => {
    let root = '';
    Given('a request for a web app "with a dark mode toggle"', () => {
      root = makeProject({
        'design/swash.json': JSON.stringify({}),
        ...tokens({ background: 1, muted: 0.3 }, { background: 0.1, muted: 0.8 }),
      });
    });
    When('the page is built', async () => {
      await project(root);
      // The page as the skill assembles it: the no-flash script in the head, the switch in the body.
      const init = readFileSync(path.join(MODE, 'init.js'), 'utf8');
      const control = readFileSync(path.join(MODE, 'switch.html'), 'utf8');
      writeFileSync(
        path.join(root, 'index.html'),
        `<head>${link}<script>${init}</script><script>window.__atHead = document.documentElement.dataset.theme ?? null</script>${PAGE_STYLE}</head><body><p>Hello</p>${control}</body>`,
      );
    });
    Then(
      'it has a switch for system, light and dark, and the choice is kept on reload',
      async () => {
        const page = await browser.newPage({ colorScheme: 'light' });
        const url = pathToFileURL(path.join(root, 'index.html')).href;
        const ground = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
        try {
          await page.goto(url);
          const choices = await page
            .locator('[data-theme-switch] [data-theme-choice]')
            .evaluateAll((nodes) => nodes.map((n) => n.getAttribute('data-theme-choice')));
          expect(choices).toEqual(['system', 'light', 'dark']);
          const light = await ground();
          await page.click('[data-theme-choice="dark"]');
          expect(await page.evaluate(() => document.documentElement.dataset.theme)).toBe('dark');
          const dark = await ground();
          expect(dark).not.toBe(light);

          await page.reload();
          // Set before the first script after it ran: nothing paints in the other mode first.
          expect(await page.evaluate(() => (window as { __atHead?: string }).__atHead)).toBe(
            'dark',
          );
          expect(await ground()).toBe(dark);
          expect(await page.getAttribute('[data-theme-choice="dark"]', 'aria-pressed')).toBe(
            'true',
          );

          await page.click('[data-theme-choice="system"]');
          await page.reload();
          expect(await page.evaluate(() => (window as { __atHead?: string }).__atHead)).toBeNull();
          expect(await ground()).toBe(light);
        } finally {
          await page.close();
        }
      },
    );
  });

  // The rendered checks, through the verify tool as the local server runs it, in a real browser.
  async function verifyPage(
    light: { background: number; muted: number },
    dark: { background: number; muted: number },
  ): Promise<Verdict> {
    const root = makeProject({
      'design/swash.json': JSON.stringify({ theme: 'light' }),
      ...tokens(light, dark),
      'index.html': `${link}${PAGE_STYLE}<p>Readable text</p>`,
    });
    mkdirSync(path.join(root, 'node_modules'));
    symlinkSync(
      path.join(REPO, 'node_modules/playwright-core'),
      path.join(root, 'node_modules/playwright-core'),
      'junction',
    );
    await project(root);
    const tool = verifyTool();
    return (await tool.run(
      tool.input.parse({ rules: ['text-contrast-minimum'] }),
      root,
    )) as Verdict;
  }
  const contrast = (verdict: Verdict) =>
    verdict.findings.filter((f) => f.ruleId === 'text-contrast-minimum');

  Scenario('checks-a-page-in-both-modes', ({ Given, When, Then }) => {
    let verdict: Verdict;
    Given('a built page with a dark palette', () => {});
    When('the rendered checks run', async () => {
      // Muted text too faint on the ground in both palettes.
      verdict = await verifyPage({ background: 1, muted: 0.7 }, { background: 0.1, muted: 0.3 });
    });
    Then('each finding names the mode it was found in, and both modes were rendered', () => {
      const findings = contrast(verdict);
      expect(findings.map((f) => (f as { mode?: string }).mode).sort()).toEqual(['dark', 'light']);
    });
  });

  Scenario('finds-a-pair-that-fails-only-in-dark', ({ Given, When, Then }) => {
    let verdict: Verdict;
    Given('a page whose muted text passes in light and fails in dark', () => {});
    When('the rendered checks run', async () => {
      verdict = await verifyPage({ background: 1, muted: 0 }, { background: 0.1, muted: 0.3 });
    });
    Then('there is a contrast finding with mode "dark"', () => {
      const findings = contrast(verdict);
      expect(findings).toHaveLength(1);
      expect((findings[0] as { mode?: string }).mode).toBe('dark');
    });
  });
});
