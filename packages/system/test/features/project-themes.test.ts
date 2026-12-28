// Steps adapted from ../prism tests/features/themes.test.ts at e84c223, the scenarios the design module handed
// over: project, generate, apply, sync and context run through the tools' public run.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describeFeature, loadFeature } from '@amiceli/vitest-cucumber';
import { expect } from 'vitest';
import { applyTool, contextTool, generateTool, syncTool, type context } from '../../src';
import type { sync } from '../../src/sync/sync';
import { makeProject, projectAt, REPO, run } from '../support';

const feature = await loadFeature(path.join(REPO, 'specs/features/project-themes.feature'));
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
const read = (root: string, file: string) => readFileSync(path.join(root, file), 'utf8');
const runProject = projectAt;
const setup = (
  theme = 'light',
  extra = 'dark',
  names = ['background', 'text'],
  maps: string[] = [],
) =>
  makeProject({
    'design/swash.json': JSON.stringify({ theme, maps }),
    'design/tokens/color.json': main,
    ...(extra ? { [`design/tokens/themes/${extra}/color.json`]: override(names) } : {}),
  });

describeFeature(feature, ({ Scenario }) => {
  Scenario(
    'projects-a-dark-theme-that-follows-the-device-and-can-be-forced',
    ({ Given, When, Then, And }) => {
      let root = '';
      Given(
        'a project whose main theme is light, with "color.background" and "color.text" in its token files and a dark theme overriding both',
        () => {
          root = setup();
        },
      );
      When('the tokens are projected', async () => {
        await runProject(root);
      });
      Then(
        '"design/css/theme-dark.css" sets both variables under "@media (prefers-color-scheme: dark)" for a root without "data-theme", and again under "[data-theme=\\"dark\\"]", each with "color-scheme: dark"',
        () => {
          const css = read(root, 'design/css/theme-dark.css');
          expect(css).toContain('@media (prefers-color-scheme: dark)');
          expect(css).toContain(':root:not([data-theme])');
          expect(css).toContain('[data-theme="dark"]');
          expect(css.match(/--color-background:/g)).toHaveLength(2);
          expect(css.match(/--color-text:/g)).toHaveLength(2);
          expect(css.match(/--color-surface: var\(--color-background\);/g)).toHaveLength(2);
          expect(css.match(/color-scheme: dark;/g)).toHaveLength(2);
        },
      );
      And(
        '"design/css/index.css" imports "theme-dark.css" after the token groups and sets "color-scheme: light" on the root',
        () => {
          const css = read(root, 'design/css/index.css');
          expect(css.indexOf('color.css')).toBeLessThan(css.indexOf('theme-dark.css'));
          expect(css).toContain('color-scheme: light');
        },
      );
      And(
        '"design/css/tokens.resolver.json" lists the main token files in the set "main" and a modifier "theme" whose default is "light" and whose "dark" context lists "../tokens/themes/dark/color.json"',
        () => {
          const r = JSON.parse(read(root, 'design/css/tokens.resolver.json')) as {
            sets: { main: { sources: unknown } };
            modifiers?: { theme: unknown };
          };
          expect(r.sets.main.sources).toEqual([{ $ref: '../tokens/color.json' }]);
          expect(r.modifiers?.theme).toEqual({
            contexts: { light: [], dark: [{ $ref: '../tokens/themes/dark/color.json' }] },
            default: 'light',
          });
        },
      );
    },
  );
  Scenario(
    'a-dark-main-theme-follows-the-device-to-an-extra-light-theme',
    ({ Given, When, Then, And }) => {
      let root = '';
      Given(
        'a project whose main theme is dark, with a light theme overriding "color.background"',
        () => {
          root = setup('dark', 'light', ['background']);
        },
      );
      When('the tokens are projected', async () => {
        await runProject(root);
      });
      Then(
        '"design/css/theme-light.css" sets it under "@media (prefers-color-scheme: light)" and under "[data-theme=\\"light\\"]"',
        () => {
          const css = read(root, 'design/css/theme-light.css');
          expect(css).toContain('@media (prefers-color-scheme: light)');
          expect(css).toContain('[data-theme="light"]');
          expect(css.match(/--color-background:/g)).toHaveLength(2);
        },
      );
      And('"design/css/index.css" sets "color-scheme: dark" on the root', () => {
        expect(read(root, 'design/css/index.css')).toContain('color-scheme: dark');
      });
    },
  );
  Scenario(
    'a-theme-the-device-does-not-name-is-applied-only-on-request',
    ({ Given, When, Then }) => {
      let root = '';
      Given('a project with a theme "high-contrast" overriding "color.text"', () => {
        root = setup('light', 'high-contrast', ['text']);
      });
      When('the tokens are projected', async () => {
        await runProject(root);
      });
      Then(
        '"design/css/theme-high-contrast.css" sets it only under "[data-theme=\\"high-contrast\\"]"',
        () => {
          const css = read(root, 'design/css/theme-high-contrast.css');
          expect(css).toContain('[data-theme="high-contrast"]');
          expect(css).toContain('--color-text:');
          expect(css).not.toContain('@media');
          expect(css).not.toContain('color-scheme');
        },
      );
    },
  );
  Scenario('the-shadcn-maps-dark-class-switches-the-dark-theme', ({ Given, When, Then }) => {
    let root = '';
    Given('a project with the shadcn map and a dark theme', () => {
      root = setup('light', 'dark', ['background'], ['shadcn']);
    });
    When('the tokens are projected', async () => {
      await runProject(root);
    });
    Then(
      'the dark theme\'s selector list in "design/css/theme-dark.css" also holds ".dark"',
      () => {
        expect(read(root, 'design/css/theme-dark.css')).toContain('[data-theme="dark"], .dark');
      },
    );
  });
  Scenario('a-project-with-one-theme-projects-as-before', ({ Given, When, Then }) => {
    let root = '';
    Given('a project with token files and no theme folders', () => {
      root = setup('light', '');
    });
    When('the tokens are projected', async () => {
      await runProject(root);
    });
    Then(
      'no theme CSS is written, and "design/css/tokens.resolver.json" has the set "main" and no modifiers',
      () => {
        const r = JSON.parse(read(root, 'design/css/tokens.resolver.json')) as {
          sets: { main: { sources: unknown } };
          modifiers?: { theme: unknown };
        };
        expect(r.sets.main.sources).toEqual([{ $ref: '../tokens/color.json' }]);
        expect(r.modifiers).toBeUndefined();
        expect(() => read(root, 'design/css/theme-dark.css')).toThrow();
      },
    );
  });
  Scenario(
    'the-colour-generator-writes-the-main-palette-and-the-other-theme',
    ({ Given, When, Then, And }) => {
      let root = '';
      Given('the colour generator with the theme "dark" and write on', () => {
        root = makeProject({ 'design/swash.json': '{"theme":"dark"}' });
      });
      When('it runs', async () => {
        await run(
          generateTool,
          {
            generator: 'colour',
            input: { brand: '#0e8f8f', scheme: 'triadic', theme: 'dark' },
            write: true,
          },
          root,
        );
      });
      Then(
        'the proposal holds "tokens/color.json" with the dark palette and "tokens/themes/light/color.json" with the light palette',
        () => {
          const main = JSON.parse(read(root, 'design/work/colour-0/tokens/color.json')) as {
            color: { ground: { $value: { components: number[] } } };
          };
          const extra = JSON.parse(
            read(root, 'design/work/colour-0/tokens/themes/light/color.json'),
          ) as typeof main;
          expect(main.color.ground.$value.components[0]).toBeLessThan(
            extra.color.ground.$value.components[0] ?? 0,
          );
        },
      );
      And('applying the proposal puts both under "design/tokens/"', async () => {
        const result = await run<{ written: string[]; note: string }>(
          applyTool(() => new Date(2026, 11, 4)),
          {
            proposal: 'colour-0',
            note: {
              id: 'colours',
              decision: 'Choose colours',
              reasonType: 'preference',
              why: 'They fit.',
            },
          },
          root,
        );
        expect(result.written).toEqual([
          'design/tokens/color.json',
          'design/tokens/themes/light/color.json',
        ]);
        expect(read(root, result.note)).toContain('design/tokens/themes/light/color.json');
      });
    },
  );
  Scenario(
    'the-theme-scan-reads-dark-declarations-into-the-dark-theme',
    ({ Given, When, Then, And }) => {
      let root = '';
      let answer: Awaited<ReturnType<typeof sync>>;
      Given(
        'a stylesheet setting "--color-bg" on ":root" and again under ".dark" and under "@media (prefers-color-scheme: dark)"',
        () => {
          root = makeProject({
            'site.css':
              ':root { --color-bg: white; --color-text: black; --color-border: black; } .dark { --color-bg: #222; --color-only: red; } [data-theme="dark"] { --color-border: #333; } @media (prefers-color-scheme: dark) { :root { --color-text: #eee; } }',
          });
        },
      );
      When('sync creates a proposal', async () => {
        answer = await run(syncTool, { proposal: 'adopt' }, root);
      });
      Then('the proposal holds the dark value in "tokens/themes/dark/" for the same path', () => {
        expect(read(root, 'design/work/adopt/tokens/themes/dark/color.json')).toContain(
          '0.13333333333333333',
        );
        expect(read(root, 'design/work/adopt/tokens/themes/dark/color.json')).toContain(
          '0.9333333333333333',
        );
        expect(read(root, 'design/work/adopt/tokens/themes/dark/color.json')).toContain('0.2');
      });
      And(
        'a dark declaration for a name the root does not set is skipped as "not in the main theme"',
        () => {
          expect(answer.skipped).toEqual(
            expect.arrayContaining([
              expect.objectContaining({
                text: '--color-only: red',
                reason: 'not in the main theme',
              }),
            ]),
          );
        },
      );
    },
  );
  Scenario('context-gives-each-themes-value', ({ Given, When, Then }) => {
    let root = '';
    let answer: Awaited<ReturnType<typeof context>>;
    Given('a project with a dark theme overriding "color.background"', () => {
      root = setup('light', 'dark', ['background']);
    });
    When('context answers for a job about the background', async () => {
      answer = await run(contextTool, { job: 'background' }, root);
    });
    Then('the token\'s answer holds its main value and, under "themes", its dark value', () => {
      expect(answer.tokens[0]).toMatchObject({
        value: 'oklch(0.9 0.1 200)',
        themes: { dark: 'oklch(0.2 0.1 200)' },
      });
    });
  });
});
