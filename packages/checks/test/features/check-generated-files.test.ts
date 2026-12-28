// From ../prism tests/features/project-tokens.test.ts (the rule "A stale generated file fails the check") and
// tests/features/themes.test.ts at e84c223. A projected project is written with @swash/design's projectTokens,
// as the system module's project tool will write it.
import path from 'node:path';
import { describeFeature, loadFeature } from '@amiceli/vitest-cucumber';
import { loadShippedRules } from '@swash/design';
import { expect, it } from 'vitest';
import type { Verdict } from '../../src/schemas/verdict';
import { check, makeProject, openProject, projectInto, REPO, writeFiles } from '../support';

const feature = await loadFeature(path.join(REPO, 'specs/features/check-generated-files.feature'));
const rules = await loadShippedRules();

const COLOR_FILE = 'design/tokens/color.json';
const oklch = (l: number, c: number, h: number) => ({ colorSpace: 'oklch', components: [l, c, h] });

function colorTokens(blue = oklch(0.62, 0.19, 255)): string {
  return JSON.stringify({
    color: {
      blue: { '500': { $type: 'color', $value: blue } },
      primary: { $type: 'color', $value: '{color.blue.500}' },
    },
  });
}

function settings(value: Record<string, unknown> = {}): Record<string, string> {
  return { 'design/swash.json': JSON.stringify(value) };
}

async function checkAt(root: string): Promise<Verdict> {
  return check({}, { files: await openProject(root), rules, media: [] });
}

function staleFinding(verdict: Verdict, file: string) {
  return verdict.findings.find(
    (f) =>
      f.ruleId === 'generated-files-current' && 'file' in f.location && f.location.file === file,
  );
}

// From ../prism tests/features/themes.test.ts at e84c223.
const color = (n: number) => ({ colorSpace: 'oklch', components: [n, 0.1, 200] });
const override = (names: string[], n = 0.2) =>
  JSON.stringify({
    color: {
      $type: 'color',
      ...Object.fromEntries(names.map((name) => [name, { $value: color(n) }])),
    },
  });
const themed = () =>
  makeProject({
    ...settings({ theme: 'light' }),
    [COLOR_FILE]: JSON.stringify({
      color: {
        $type: 'color',
        background: { $value: color(0.9) },
        text: { $value: color(0.1) },
        primary: { $value: color(0.5) },
        surface: { $value: '{color.background}' },
      },
    }),
    'design/tokens/themes/dark/color.json': override(['background', 'text']),
  });

describeFeature(feature, ({ Scenario }) => {
  let root = '';
  let verdict: Verdict;
  const run = async () => {
    verdict = await checkAt(root);
  };

  Scenario('passes-a-project-whose-generated-files-are-current', ({ Given, When, Then, And }) => {
    Given('a projected project with a colour token file', () => {
      root = makeProject({ ...settings(), [COLOR_FILE]: colorTokens() });
      projectInto(root);
    });
    When('the project is checked', run);
    Then('there is no finding for "generated-files-current"', () => {
      expect(verdict.findings.filter((f) => f.ruleId === 'generated-files-current')).toEqual([]);
    });
    And('the coverage lists "design/css/color.css" as read with the format "generated-css"', () => {
      expect(verdict.coverage.read).toContainEqual({
        file: 'design/css/color.css',
        format: 'generated-css',
      });
    });
  });

  Scenario(
    'reports-a-generated-file-that-no-longer-matches-the-tokens',
    ({ Given, When, Then }) => {
      Given('a projected project whose colour token is changed afterwards', () => {
        root = makeProject({ ...settings(), [COLOR_FILE]: colorTokens() });
        projectInto(root);
        writeFiles(root, { [COLOR_FILE]: colorTokens(oklch(0.5, 0.19, 255)) });
      });
      When('the project is checked', run);
      Then(
        'there is a finding for "generated-files-current" in "design/css/color.css" saying "is stale"',
        () => {
          const finding = staleFinding(verdict, 'design/css/color.css');
          expect(finding?.message).toContain('is stale');
          expect(finding && 'line' in finding.location ? finding.location.line : undefined).toBe(1);
          expect(staleFinding(verdict, 'design/css/index.css')).toBeUndefined();
        },
      );
    },
  );

  Scenario('reports-a-generated-file-that-is-missing', ({ Given, When, Then }) => {
    Given('a project with a colour token file that was never projected', () => {
      root = makeProject({ ...settings(), [COLOR_FILE]: colorTokens() });
    });
    When('the project is checked', run);
    Then(
      'there is a finding for "generated-files-current" in "design/css/index.css" saying "is missing"',
      () => {
        expect(staleFinding(verdict, 'design/css/index.css')?.message).toContain('is missing');
      },
    );
  });

  Scenario('reports-a-generated-file-that-is-no-longer-produced', ({ Given, When, Then }) => {
    Given(
      'a projected project with the map "shadcn" that is then switched off in the settings',
      () => {
        root = makeProject({ ...settings({ maps: ['shadcn'] }), [COLOR_FILE]: colorTokens() });
        projectInto(root);
        writeFiles(root, settings());
      },
    );
    When('the project is checked', run);
    Then(
      'there is a finding for "generated-files-current" in "design/css/shadcn.css" saying "is no longer produced"',
      () => {
        expect(staleFinding(verdict, 'design/css/shadcn.css')?.message).toContain(
          'is no longer produced',
        );
      },
    );
  });

  Scenario('skips-a-hand-written-file-in-the-generated-folder', ({ Given, When, Then }) => {
    Given('a projected project with a hand-written "design/css/extra.css"', () => {
      root = makeProject({
        ...settings(),
        [COLOR_FILE]: colorTokens(),
        'design/css/extra.css': '.x { color: red; }\n',
      });
      projectInto(root);
    });
    When('the project is checked', run);
    Then(
      'the coverage lists "design/css/extra.css" as skipped with the reason "not a generated file"',
      () => {
        expect(verdict.coverage.skipped).toContainEqual({
          file: 'design/css/extra.css',
          reason: 'not a generated file',
        });
      },
    );
  });

  Scenario('a-stale-theme-file-or-resolver-fails-the-check', ({ Given, When, Then }) => {
    const reported = (file: string) =>
      verdict.findings.some(
        (f) =>
          f.ruleId === 'generated-files-current' &&
          'file' in f.location &&
          f.location.file === file &&
          f.message.includes('stale'),
      );
    Given('a projected project with a dark theme', () => {
      root = themed();
      projectInto(root);
    });
    When('a dark theme value changes and the project is checked without projecting', async () => {
      writeFiles(root, {
        'design/tokens/themes/dark/color.json': override(['background', 'text'], 0.3),
      });
      await run();
    });
    Then('"design/css/theme-dark.css" is reported stale by "generated-files-current"', () => {
      expect(reported('design/css/theme-dark.css')).toBe(true);
    });
    When('a new token file is added and the project is checked without projecting', async () => {
      writeFiles(root, {
        'design/tokens/space.json': JSON.stringify({
          space: { gap: { $type: 'number', $value: 1 } },
        }),
      });
      await run();
    });
    Then('"design/css/tokens.resolver.json" is reported stale', () => {
      expect(reported('design/css/tokens.resolver.json')).toBe(true);
    });
  });
  Scenario('reports-a-stale-map', ({ Given, When, Then }) => {
    const described = (text: string) =>
      JSON.stringify({
        color: { primary: { $type: 'color', $value: oklch(0.5, 0.1, 200), $description: text } },
      });
    Given('a projected project whose token description is changed afterwards', () => {
      root = makeProject({ ...settings(), [COLOR_FILE]: described('The one action.') });
      projectInto(root);
      writeFiles(root, { [COLOR_FILE]: described('The main action, once per screen.') });
    });
    When('the project is checked', run);
    Then(
      'there is a finding for "generated-files-current" in "design/maps/tokens.yaml" saying "is stale"',
      () => {
        expect(staleFinding(verdict, 'design/maps/tokens.yaml')?.message).toContain('is stale');
        expect(staleFinding(verdict, 'design/css/color.css')).toBeUndefined();
      },
    );
  });
  Scenario('reports-a-stale-design-md', ({ Given, When, Then }) => {
    const primary = (n: number) =>
      JSON.stringify({ color: { primary: { $type: 'color', $value: oklch(n, 0.1, 200) } } });
    Given('a projected project whose primary colour is changed afterwards', () => {
      root = makeProject({ ...settings(), [COLOR_FILE]: primary(0.5) });
      projectInto(root);
      writeFiles(root, { [COLOR_FILE]: primary(0.6) });
    });
    When('the project is checked', run);
    Then(
      'there is a finding for "generated-files-current" in "DESIGN.md" saying "is stale"',
      () => {
        expect(staleFinding(verdict, 'DESIGN.md')?.message).toContain('is stale');
      },
    );
  });
});

// Beyond the scenario (a unit-level pin): the component map is kept current too, not only the token map.
it('reports a component map that no longer matches the component entries', async () => {
  const entry = (use: string) =>
    `---\nid: button\n---\n\n## Use it for\n\n${use}\n\n## Do not use it for\n\nA link.\n`;
  const project = makeProject({
    ...settings(),
    [COLOR_FILE]: colorTokens(),
    'design/components/button.md': entry('The main action.'),
  });
  projectInto(project);
  writeFiles(project, { 'design/components/button.md': entry('Any action.') });
  expect(staleFinding(await checkAt(project), 'design/maps/components.yaml')?.message).toContain(
    'is stale',
  );
});
