// From ../prism tests/features/themes.test.ts and tests/slow/themes.test.ts at e84c223: the scenarios of
// checking each theme.
import { mkdirSync, rmSync, symlinkSync } from 'node:fs';
import path from 'node:path';
import { describeFeature, loadFeature } from '@amiceli/vitest-cucumber';
import { loadShippedRules } from '@swash/design';
import { expect } from 'vitest';
import { verifyTool } from '../../src';
import type { Verdict } from '../../src/schemas/verdict';
import {
  check,
  makeProject,
  noBrowser,
  openProject,
  projectInto,
  REPO,
  verify,
  writeFiles,
} from '../support';

const feature = await loadFeature(path.join(REPO, 'specs/features/check-themes.feature'));
const rules = await loadShippedRules();
const color = (n: number) => ({ colorSpace: 'oklch', components: [n, 0.1, 200] });
const main = JSON.stringify({
  color: {
    $type: 'color',
    background: { $value: color(0.9) },
    text: { $value: color(0.1) },
    primary: { $value: color(0.5) },
    surface: { $value: '{color.background}' },
  },
});
const override = (names: string[], n = 0.2) =>
  JSON.stringify({
    color: {
      $type: 'color',
      ...Object.fromEntries(names.map((name) => [name, { $value: color(n) }])),
    },
  });
const setup = (names = ['background', 'text']) =>
  makeProject({
    'design/swash.json': JSON.stringify({ theme: 'light', maps: [] }),
    'design/tokens/color.json': main,
    'design/tokens/themes/dark/color.json': override(names),
  });

describeFeature(feature, ({ Scenario }) => {
  Scenario('matches-a-colour-only-the-dark-theme-gives-to-its-token', ({ Given, When, Then }) => {
    let root = '';
    let verdict: Verdict;
    Given(
      'a project with a dark theme whose "color.background" is "#17191d", and a stylesheet using "#17191d"',
      () => {
        root = setup(['background']);
        writeFiles(root, {
          'design/tokens/themes/dark/color.json': JSON.stringify({
            color: {
              background: {
                $type: 'color',
                $value: { colorSpace: 'srgb', components: [23 / 255, 25 / 255, 29 / 255] },
              },
            },
          }),
          'design/tokens/color.json': JSON.stringify({
            color: { $type: 'color', background: { $value: color(0.9) } },
          }),
          'site.css': 'body { background: #17191d; }',
        });
      },
    );
    When('the stylesheet is checked', async () => {
      verdict = await check({}, { files: await openProject(root), rules, media: [] });
    });
    Then(
      'the off-system colour finding gives the exact fix "var(--color-background)", as for a value the main theme holds',
      () => {
        expect(
          verdict.findings.find((f) => f.ruleId === 'off-system-colour')?.fix?.replacement,
        ).toBe('var(--color-background)');
      },
    );
  });

  Scenario('renders-each-theme-in-the-render-plan', ({ Given, When, Then, And }) => {
    let root = '';
    let verdict: Verdict;
    const collaborators = async () => ({
      files: await openProject(root),
      rules,
      // The scenario gives its own evidence, as from a computer where no browser starts.
      render: noBrowser,
      media: [
        {
          id: 'web',
          canvases: [
            { name: 'phone', width: 390 },
            { name: 'tablet', width: 768 },
          ],
        },
      ],
    });
    Given('a project whose main theme is light, with a dark theme, and one HTML page', () => {
      root = setup();
      writeFiles(root, { 'index.html': '<p>Hello</p>' });
    });
    When('the project is checked', async () => {
      verdict = await check({}, await collaborators());
    });
    Then('the render plan lists the themes "light" and "dark", in that order', () => {
      expect(verdict.renderPlan?.themes).toEqual(['light', 'dark']);
      expect(verdict.renderPlan?.pages[0]?.runs).toEqual(
        ['light', 'dark'].map((theme) => ({
          theme,
          run: `window.__swash.run("index.html", "${theme}")`,
        })),
      );
    });
    And(
      'where no browser can start, evidence for the page at each width in each theme is accepted, and evidence naming a theme the project does not have is refused',
      async () => {
        const plan = verdict.renderPlan;
        const page = plan?.pages[0];
        if (!plan?.themes || !page) throw new Error('Expected a themed plan');
        const themes = plan.themes;
        const evidence = page.widths.flatMap((width) =>
          themes.map((theme) => ({
            version: plan.version,
            planId: page.planId,
            page: page.page,
            width,
            theme,
            rulesRun: verdict.coverage.needsRender,
            findings: [],
            omitted: [],
            unverified: [],
          })),
        );
        expect((await verify({ evidence }, await collaborators())).coverage.needsRender).toEqual(
          [],
        );
        const first = evidence[0];
        if (!first) throw new Error('Expected evidence');
        await expect(
          verify({ evidence: [{ ...first, theme: 'unknown' }] }, await collaborators()),
        ).rejects.toThrow('theme');
        const missing = { ...first, theme: undefined };
        await expect(verify({ evidence: [missing] }, await collaborators())).rejects.toThrow(
          'theme',
        );
        const partial = await verify(
          { evidence: evidence.filter((e) => e.theme === 'light') },
          await collaborators(),
        );
        expect(partial.coverage.needsRender.length).toBeGreaterThan(0);
        const oldId = page.planId;
        writeFiles(root, { 'design/tokens/themes/high-contrast/color.json': override(['text']) });
        expect((await check({}, await collaborators())).renderPlan?.pages[0]?.planId).not.toBe(
          oldId,
        );
        rmSync(path.join(root, 'design/tokens/themes/dark'), { recursive: true });
        rmSync(path.join(root, 'design/tokens/themes/high-contrast'), { recursive: true });
        const single = await check({}, await collaborators());
        expect(single.renderPlan?.themes).toBeUndefined();
        expect(single.renderPlan?.pages[0]?.run).toBe('window.__swash.run("index.html")');
        await expect(
          verify(
            { evidence: [{ ...first, planId: single.renderPlan?.pages[0]?.planId ?? '' }] },
            await collaborators(),
          ),
        ).rejects.toThrow('theme');
      },
    );
  });

  Scenario(
    'reports-low-contrast-in-the-dark-theme-as-a-finding-of-its-own',
    ({ Given, When, Then }) => {
      let root = '';
      let verdict: Verdict;
      Given(
        'a page using the token variables, whose text passes contrast in light and fails in the dark theme',
        () => {
          const colour = (n: number) => ({ colorSpace: 'srgb', components: [n, n, n] });
          root = makeProject({
            'design/swash.json': JSON.stringify({ theme: 'light' }),
            'design/tokens/color.json': JSON.stringify({
              color: {
                $type: 'color',
                background: { $value: colour(1) },
                text: { $value: colour(0) },
              },
            }),
            'design/tokens/themes/dark/color.json': JSON.stringify({
              color: {
                $type: 'color',
                background: { $value: colour(0.1) },
                text: { $value: colour(0.3) },
              },
            }),
            'index.html':
              '<link rel="stylesheet" href="design/css/index.css"><style>body { background: var(--color-background); color: var(--color-text) }</style><p>Readable text</p>',
          });
          mkdirSync(path.join(root, 'node_modules'));
          symlinkSync(
            path.join(REPO, 'node_modules/playwright-core'),
            path.join(root, 'node_modules/playwright-core'),
            'junction',
          );
          projectInto(root);
        },
      );
      When('the page is rendered and verified in each theme', async () => {
        // A real browser, through the verify tool as the local server runs it.
        const tool = verifyTool();
        verdict = (await tool.run(
          tool.input.parse({ rules: ['text-contrast-minimum'] }),
          root,
        )) as Verdict;
      });
      Then('there is one contrast finding, naming the dark theme', () => {
        const findings = verdict.findings.filter((f) => f.ruleId === 'text-contrast-minimum');
        expect(findings).toHaveLength(1);
        expect(findings[0]?.message).toContain('(dark theme)');
      });
    },
  );
});
