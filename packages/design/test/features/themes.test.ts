// Steps adapted from ../prism tests/features/themes.test.ts at e84c223 (its theme-validation outline): the
// design folder is validated by the validate-design tool instead of Prism's whole check.
import path from 'node:path';
import { describeFeature, loadFeature } from '@amiceli/vitest-cucumber';
import { expect } from 'vitest';
import { makeProject, problemsOf, REPO, validate, writeFiles, type Validation } from '../support';

const feature = await loadFeature(path.join(REPO, 'specs/features/themes.feature'));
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

describeFeature(feature, ({ ScenarioOutline }) => {
  ScenarioOutline('refuses-a-theme-that-breaks-a-rule', ({ Given, When, Then }, variables) => {
    let root = '';
    let result: Validation;
    Given('a project whose main theme is light, with <case>', () => {
      const c = String(variables.case);
      root = makeProject({
        'design/swash.json': JSON.stringify({ theme: 'light' }),
        'design/tokens/color.json': main,
      });
      if (c.includes('color.brand'))
        writeFiles(root, { 'design/tokens/themes/dark/color.json': override(['brand']) });
      else if (c.includes('dimension'))
        writeFiles(root, {
          'design/tokens/themes/dark/color.json': JSON.stringify({
            color: { primary: { $type: 'dimension', $value: { value: 1, unit: 'px' } } },
          }),
        });
      else if (c.includes('named "light"'))
        writeFiles(root, { 'design/tokens/themes/light/color.json': override(['text']) });
      else if (c.includes('named "Dark"'))
        writeFiles(root, { 'design/tokens/themes/Dark/color.json': override(['text']) });
      else writeFiles(root, { 'design/tokens/themes/color.json': override(['text']) });
    });
    When('the design folder is validated', async () => {
      result = await validate(root);
    });
    Then('the problem at <field> says <message>', () => {
      const wanted = JSON.parse(String(variables.message)) as string;
      expect(problemsOf(result)).toContainEqual(
        expect.objectContaining({ field: variables.field, message: wanted }),
      );
    });
  });
});
