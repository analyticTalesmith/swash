// From ../prism tests/features/expression-sets.test.ts at e84c223.
import path from 'node:path';
import { describeFeature, loadFeature } from '@amiceli/vitest-cucumber';
import { expect } from 'vitest';
import { parseTokens } from '@swash/design';
import { projectTokens } from '@swash/design';
import { check } from '../support';
import { openProject } from '../support';
import { loadShippedRules } from '@swash/design';
import { makeProject, REPO } from '../support';

const feature = await loadFeature(path.join(REPO, 'specs/features/expression-sets.feature'));
const file = 'design/tokens/expression.json';
const number = (value: number) => ({
  $type: 'number',
  $value: value,
  $extensions: { swash: { unit: 'deg' } },
});
const dimension = (value: number) => ({ $type: 'dimension', $value: { value, unit: 'px' } });
const group = (kind: string, properties: string[], members: object) => ({
  $extensions: { swash: { expression: kind, properties } },
  ...members,
});
const valid = () => ({
  expression: {
    tilt: group('range', ['rotate'], { min: number(-6), max: number(6) }),
    shape: group('set', ['border-radius'], {
      zero: dimension(0),
      round: dimension(8),
      pill: dimension(999),
    }),
  },
});
const input = (data: unknown) => [{ file, data }];

describeFeature(feature, ({ Scenario, ScenarioOutline }) => {
  Scenario('a-range-and-a-set-validate-and-project', ({ Given, When, Then }) => {
    Given('expression tokens with a tilt range and shape set', () => {});
    When('the expression tokens are parsed and projected', () => {});
    Then('the tokens are valid and their CSS has units', () => {
      expect(parseTokens(input(valid())).problems).toEqual([]);
      expect(projectTokens(input(valid()), {}).get('design/css/expression.css')).toContain(
        '--expression-tilt-min: -6deg;',
      );
    });
  });
  ScenarioOutline('invalid-expression-groups-are-reported', ({ Given, When, Then }, variables) => {
    const vars = variables as Record<string, string>;
    Given('an invalid expression group "<case>"', () => {});
    When('the expression tokens are parsed', () => {});
    Then('the expression group has a problem', () => {
      const cases: Record<string, object> = {
        missing: group('range', ['rotate'], { min: number(0) }),
        extra: group('range', ['rotate'], { min: number(0), max: number(1), extra: number(1) }),
        mixed: group('set', ['rotate'], { a: number(0), b: dimension(1) }),
        reversed: group('range', ['rotate'], { min: number(1), max: number(0) }),
        property: group('set', ['unknown'], { a: number(0) }),
        'colour property': group('set', ['rotate'], {
          a: { $type: 'color', $value: { colorSpace: 'srgb', components: [0, 0, 0] } },
        }),
      };
      expect(
        parseTokens(input({ expression: { test: cases[vars.case ?? ''] } })).problems.some(
          (p) => p.file === file && p.field.startsWith('expression.test'),
        ),
      ).toBe(true);
    });
  });
  ScenarioOutline('governed-values-are-checked', ({ Given, When, Then }, variables) => {
    const vars = variables as Record<string, string>;
    let findings: Awaited<ReturnType<typeof check>>['findings'] = [];
    Given('expression tokens with a tilt range and shape set', () => {});
    When('the expression value "<declaration>" is checked in a <format> file', async () => {
      findings = await run(vars.declaration ?? '', valid(), vars.format);
    });
    Then('the expression finding is "<message>"', () => {
      expect(findings.map((f) => f.message)).toEqual(vars.message === 'none' ? [] : [vars.message]);
    });
  });
  Scenario('no-expression-file', ({ When, Then }) => {
    let findings: Awaited<ReturnType<typeof check>>['findings'] = [];
    When('rotate without expression tokens is checked', async () => {
      findings = await run('rotate: 45deg');
    });
    Then('there is no expression finding', () => {
      expect(findings).toEqual([]);
    });
  });
});
async function run(declaration: string, data?: unknown, format = 'CSS') {
  const root = makeProject({
    'design/swash.json': '{}',
    ...(format === 'HTML'
      ? { 'page.html': `<p style="${declaration}">Hi</p>` }
      : { 'site.css': `.x { ${declaration}; }` }),
    ...(data ? { [file]: JSON.stringify(data) } : {}),
  });
  const rules = (await loadShippedRules()).filter((r) => r.record.id === 'expression-value-in-set');
  expect(rules).toHaveLength(1);
  return (await check({}, { files: await openProject(root), rules, media: [] })).findings;
}
