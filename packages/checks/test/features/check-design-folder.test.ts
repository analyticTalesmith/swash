// From ../prism tests/features/project-tokens.test.ts (the rule "Every token problem names the file and the
// field") and tests/features/context-with-decisions.test.ts ("Component entries are validated in full") at
// e84c223: validation problems the check refuses with.
import path from 'node:path';
import { describeFeature, loadFeature } from '@amiceli/vitest-cucumber';
import { DesignFolderError, loadShippedRules } from '@swash/design';
import { expect } from 'vitest';
import type { Verdict } from '../../src/schemas/verdict';
import { check, makeProject, openProject, REPO } from '../support';

const feature = await loadFeature(path.join(REPO, 'specs/features/check-design-folder.feature'));
const rules = await loadShippedRules();

const COLOR_FILE = 'design/tokens/color.json';
const oklch = (l: number, c: number, h: number) => ({ colorSpace: 'oklch', components: [l, c, h] });
const SPACE_TOKENS = JSON.stringify({
  space: { gap: { $type: 'dimension', $value: { value: 1, unit: 'rem' } } },
});

function settings(value: Record<string, unknown> = {}): Record<string, string> {
  return { 'design/swash.json': JSON.stringify(value) };
}

async function checkAt(root: string): Promise<Verdict> {
  return check({}, { files: await openProject(root), rules, media: [] });
}

async function failure(promise: Promise<unknown>): Promise<DesignFolderError> {
  const error = await promise.then(
    () => undefined,
    (thrown: unknown) => thrown,
  );
  expect(error).toBeInstanceOf(DesignFolderError);
  return error as DesignFolderError;
}

function expectProblem(error: DesignFolderError, file: string, field: string): void {
  expect(
    error.problems.some((p) => p.file === file && p.field === field),
    error.message,
  ).toBe(true);
}

const BAD_TOKENS: Record<string, Record<string, unknown>> = {
  'a colour is a string': {
    [COLOR_FILE]: { color: { primary: { $type: 'color', $value: 'oklch(0.62 0.19 255)' } } },
  },
  'a dimension is in em': {
    'design/tokens/space.json': {
      space: { gap: { $type: 'dimension', $value: { value: 1, unit: 'em' } } },
    },
  },
  'an alias points at a missing token': {
    [COLOR_FILE]: { color: { primary: { $type: 'color', $value: '{color.blu.500}' } } },
  },
  'an alias points at a dimension from a colour': {
    [COLOR_FILE]: { color: { primary: { $type: 'color', $value: '{space.gap}' } } },
    'design/tokens/space.json': JSON.parse(SPACE_TOKENS) as unknown,
  },
  'two aliases point at each other': {
    [COLOR_FILE]: {
      color: {
        $type: 'color',
        a: { $value: '{color.b}' },
        b: { $value: '{color.a}' },
      },
    },
  },
  'a name has a space': {
    [COLOR_FILE]: { color: { 'primary blue': { $type: 'color', $value: oklch(0.5, 0.1, 200) } } },
  },
  'a token has no type': {
    'design/tokens/size.json': { size: { gap: { $value: { value: 1, unit: 'rem' } } } },
  },
  'a path is defined in two files': {
    'design/tokens/brand.json': {
      color: { primary: { $type: 'color', $value: oklch(0.5, 0.1, 200) } },
    },
    [COLOR_FILE]: { color: { primary: { $type: 'color', $value: oklch(0.6, 0.1, 200) } } },
  },
  'a token uses $ref': {
    [COLOR_FILE]: { color: { primary: { $type: 'color', $ref: '#/color/blue' } } },
  },
  'a token has an unknown key "$mode"': {
    [COLOR_FILE]: {
      color: { primary: { $type: 'color', $value: oklch(0.5, 0.1, 200), $mode: 'dark' } },
    },
  },
  'a token file is named "index"': {
    'design/tokens/index.json': { zz: { $type: 'number', $value: 3 } },
  },
  'a token file is named "Index"': {
    'design/tokens/Index.json': { zz: { $type: 'number', $value: 3 } },
  },
  'a token sits at the top of a file': {
    [COLOR_FILE]: { $type: 'number', $value: 1 },
  },
  'two paths give the same CSS name': {
    [COLOR_FILE]: {
      color: {
        $type: 'color',
        'a-b': { $value: oklch(0.5, 0.1, 200) },
        a: { b: { $value: oklch(0.6, 0.1, 200) } },
      },
    },
  },
  'an alias points at a group': {
    [COLOR_FILE]: {
      color: {
        $type: 'color',
        blue: { '500': { $value: oklch(0.5, 0.1, 250) } },
        primary: { $value: '{color.blue}' },
      },
    },
  },
  'a token holds a child token': {
    [COLOR_FILE]: {
      color: {
        $type: 'color',
        blue: { $value: oklch(0.5, 0.1, 250), light: { $value: oklch(0.8, 0.1, 250) } },
      },
    },
  },
  'a font list is empty': {
    'design/tokens/font.json': { font: { body: { $type: 'fontFamily', $value: [] } } },
  },
};

function asFiles(spec: Record<string, unknown>): Record<string, string> {
  return Object.fromEntries(
    Object.entries(spec).map(([file, data]) => [file, JSON.stringify(data)]),
  );
}

// From ../prism tests/features/context-with-decisions.test.ts at e84c223, with a smaller button entry.
const BUTTON_FILE = 'design/components/button.md';
const BUTTON: Record<string, string> = {
  id: 'button',
  code: 'src/components/ui/button.tsx',
  export: 'Button',
  variants: '[primary, ghost]',
  states: '[default, hover, focus-visible, disabled]',
};
const entry = (front: Record<string, string>) =>
  `${['---', ...Object.entries(front).map(([key, value]) => `${key}: ${value}`), '---'].join('\n')}\n`;
const BAD_ENTRIES: Record<string, Record<string, string>> = {
  'the variants are text, not a list': { variants: 'primary' },
  'there is an unknown field "colour"': { colour: 'teal' },
  'a token pattern has a space': { tokens: '["color action", radius.control]' },
  'the code path leaves the project': { code: '../outside/button.tsx' },
  'a state is not an id': { states: '[Hover State]' },
};

describeFeature(feature, ({ Rule }) => {
  Rule(
    'Every token problem names the file and the field',
    ({ RuleScenario, RuleScenarioOutline }) => {
      RuleScenarioOutline(
        'names-the-file-and-field-of-a-bad-token',
        ({ Given, When, Then }, variables) => {
          let root = '';
          let error: DesignFolderError;
          Given('a token file where <problem>', () => {
            const { problem } = variables as Record<string, string>;
            root = makeProject({ ...settings(), ...asFiles(BAD_TOKENS[problem ?? ''] ?? {}) });
          });
          When('the project is checked', async () => {
            error = await failure(checkAt(root));
          });
          Then('it fails with a problem in "<file>" at "<field>"', () => {
            const { file, field, problem } = variables as Record<string, string>;
            expectProblem(error, file ?? '', field ?? '');
            if (problem === 'a token uses $ref')
              expect(error.problems).toContainEqual({
                file,
                field,
                message:
                  "the resolver is generated; put a theme's values in design/tokens/themes/<name>/",
              });
          });
        },
      );

      RuleScenario('refuses-the-tailwind-map-without-a-prefix', ({ Given, When, Then }) => {
        let root = '';
        let error: DesignFolderError;
        Given('a project whose settings turn on the map "tailwind" with no prefix', () => {
          root = makeProject(settings({ maps: ['tailwind'] }));
        });
        When('the project is checked', async () => {
          error = await failure(checkAt(root));
        });
        Then('it fails with a problem in "design/swash.json" at "maps.0"', () => {
          expectProblem(error, 'design/swash.json', 'maps.0');
        });
      });
    },
  );

  Rule('Component entries are validated in full', ({ RuleScenarioOutline }) => {
    RuleScenarioOutline(
      'names-the-file-and-field-of-a-bad-component-entry',
      ({ Given, When, Then }, variables) => {
        const vars = (key: string): string => String((variables as Record<string, unknown>)[key]);
        let root = '';
        let error: DesignFolderError;
        Given('a component entry where <problem>', () => {
          const change = BAD_ENTRIES[vars('problem')];
          if (change === undefined) throw new Error(`no problem ${vars('problem')}`);
          root = makeProject({ ...settings(), [BUTTON_FILE]: entry({ ...BUTTON, ...change }) });
        });
        When('the project is checked', async () => {
          error = await failure(checkAt(root));
        });
        Then('it fails with a problem in "design/components/button.md" at "<field>"', () => {
          expectProblem(error, BUTTON_FILE, vars('field'));
        });
      },
    );
  });
});
