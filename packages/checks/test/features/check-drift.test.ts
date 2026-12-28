// From ../prism tests/features/check-drift.test.ts at e84c223.
import path from 'node:path';
import { describeFeature, loadFeature } from '@amiceli/vitest-cucumber';
import { expect, test } from 'vitest';
import { openProject } from '../support';
import { loadShippedRules } from '@swash/design';
import { check } from '../support';
import type { Verdict } from '../../src/schemas/verdict';
import { makeProject, REPO, writeFiles } from '../support';

const feature = await loadFeature(path.join(REPO, 'specs/features/check-drift.feature'));
const rules = await loadShippedRules();
const color = JSON.stringify({
  color: {
    $type: 'color',
    primary: { $value: { colorSpace: 'srgb', components: [0, 0, 0] } },
    ink: { $value: { colorSpace: 'srgb', components: [1, 1, 1] } },
  },
});
const space = JSON.stringify({
  space: { row: { $type: 'dimension', $value: { value: 1, unit: 'rem' } } },
});

describeFeature(feature, ({ Rule }) => {
  let root = '',
    file = '',
    source = '';
  let verdict: Verdict;
  const setup = () => {
    root = makeProject({
      'design/swash.json': '{}',
      'design/tokens/color.json': color,
      'design/tokens/space.json': space,
    });
  };
  const holding = (name: string, text: string) => {
    file = name;
    source = text;
    writeFiles(root, { [name]: text });
  };
  const run = async () => {
    verdict = await check({}, { files: await openProject(root), rules, media: [] });
  };
  const findings = (id: string) => verdict.findings.filter((f) => f.ruleId === id);
  const pos = (text: string) => {
    const before = source.slice(0, source.indexOf(text)).split('\n');
    return { line: before.length, column: (before.at(-1) ?? '').length + 1 };
  };
  const entry = (code: string, name?: string) => {
    root = makeProject({
      'design/swash.json': '{}',
      'design/components/switch.md': `---\nid: switch\ncode: ${code}\n${name ? `export: ${name}\n` : ''}---\n`,
    });
  };
  Rule(
    'A token variable the code names must exist',
    ({ RuleBackground, RuleScenario, RuleScenarioOutline }) => {
      RuleBackground(({ Given }) => {
        Given(
          'a project with colour tokens "color.primary" and "color.ink" and space token "space.row"',
          setup,
        );
      });
      RuleScenarioOutline(
        'reports-a-token-variable-no-token-gives',
        ({ Given, When, Then, And }, variables) => {
          const v = variables as Record<string, string>;
          Given('the file "<file>" holding <source>', () => {
            holding(v.file ?? '', v.source ?? '');
          });
          When('the project is checked', run);
          Then(
            'there is one finding for "token-variable-known" at "<observed>" on its line and column, with no fix',
            () => {
              const result = findings('token-variable-known');
              expect(result).toHaveLength(1);
              expect(result[0]).toMatchObject({
                ruleId: 'token-variable-known',
                location: { file, ...pos(v.observed ?? '') },
                observed: v.observed,
              });
              expect(result[0]?.fix).toBeUndefined();
            },
          );
          And(
            'its message is "is not a token variable; nearest: color.ink (--color-ink), color.primary (--color-primary)"',
            () => {
              expect(findings('token-variable-known')[0]?.message).toBe(
                'is not a token variable; nearest: color.ink (--color-ink), color.primary (--color-primary)',
              );
            },
          );
        },
      );
      RuleScenario('leaves-known-and-unrelated-variables-alone', ({ Given, When, Then }) => {
        Given(
          'the file "site.css" holding .a { color: var(--color-primary); padding: var(--space-row); width: var(--sidebar-width); }',
          () => {
            holding(
              'site.css',
              '.a { color: var(--color-primary); padding: var(--space-row); width: var(--sidebar-width); }',
            );
          },
        );
        When('the project is checked', run);
        Then('there is no "token-variable-known" finding', () => {
          expect(findings('token-variable-known')).toEqual([]);
        });
      });
      RuleScenario('reads-the-namespace-from-swash-json', ({ Given, And, When, Then }) => {
        Given('the org prefix "acme"', () => {
          writeFiles(root, { 'design/swash.json': '{"orgPrefix":"acme"}' });
        });
        And(
          'the file "site.css" holding .a { color: var(--acme-color-brand); background: var(--color-brand); }',
          () => {
            holding(
              'site.css',
              '.a { color: var(--acme-color-brand); background: var(--color-brand); }',
            );
          },
        );
        When('the project is checked', run);
        Then(
          'there is one finding for "token-variable-known", at "var(--acme-color-brand)"',
          () => {
            const f = findings('token-variable-known');
            expect(f).toHaveLength(1);
            expect(f[0]).toMatchObject({
              observed: 'var(--acme-color-brand)',
              location: { file, ...pos('var(--acme-color-brand)') },
              message:
                'is not a token variable; nearest: color.ink (--acme-color-ink), color.primary (--acme-color-primary)',
            });
            expect(f[0]?.fix).toBeUndefined();
          },
        );
      });
    },
  );
  Rule("A component entry's code must exist", ({ RuleScenario, RuleScenarioOutline }) => {
    RuleScenario('reports-a-code-file-that-does-not-exist', ({ Given, When, Then }) => {
      Given(
        'a component entry "switch" whose code is "src/ui/switch.tsx", and no such file',
        () => {
          entry('src/ui/switch.tsx');
        },
      );
      When('the project is checked', run);
      Then(
        'there is a "component-code-present" finding at the line of "code" in "design/components/switch.md" saying "src/ui/switch.tsx does not exist"',
        () => {
          const f = findings('component-code-present');
          expect(f).toHaveLength(1);
          expect(f[0]).toMatchObject({
            location: { file: 'design/components/switch.md', line: 3, column: 1 },
            observed: 'src/ui/switch.tsx',
            message: 'src/ui/switch.tsx does not exist',
          });
          expect(f[0]?.fix).toBeUndefined();
        },
      );
    });
    RuleScenario('reports-a-missing-export', ({ Given, And, When, Then }) => {
      Given(
        'a component entry "switch" whose code is "src/ui/switch.tsx" and export is "Switch"',
        () => {
          entry('src/ui/switch.tsx', 'Switch');
        },
      );
      And('the file "src/ui/switch.tsx" holding export function Toggle() { return null; }', () => {
        holding('src/ui/switch.tsx', 'export function Toggle() { return null; }');
      });
      When('the project is checked', run);
      Then(
        'there is a "component-code-present" finding at the line of "export" in "design/components/switch.md" saying "src/ui/switch.tsx has no export named Switch"',
        () => {
          const f = findings('component-code-present');
          expect(f).toHaveLength(1);
          expect(f[0]).toMatchObject({
            location: { file: 'design/components/switch.md', line: 4, column: 1 },
            observed: 'Switch',
            message: 'src/ui/switch.tsx has no export named Switch',
          });
          expect(f[0]?.fix).toBeUndefined();
        },
      );
    });
    RuleScenarioOutline(
      'finds-the-export-however-it-is-written',
      ({ Given, And, When, Then }, variables) => {
        Given(
          'a component entry "switch" whose code is "src/ui/switch.tsx" and export is "Switch"',
          () => {
            entry('src/ui/switch.tsx', 'Switch');
          },
        );
        And('the file "src/ui/switch.tsx" holding <source>', () => {
          holding('src/ui/switch.tsx', String((variables as Record<string, unknown>).source));
        });
        When('the project is checked', run);
        Then('there is no "component-code-present" finding', () => {
          expect(findings('component-code-present')).toEqual([]);
        });
      },
    );
    RuleScenario('checks-only-that-a-file-of-another-kind-exists', ({ Given, And, When, Then }) => {
      Given(
        'a component entry "switch" whose code is "src/ui/Switch.vue" and export is "Switch"',
        () => {
          entry('src/ui/Switch.vue', 'Switch');
        },
      );
      And('the file "src/ui/Switch.vue" holding <template><button /></template>', () => {
        holding('src/ui/Switch.vue', '<template><button /></template>');
      });
      When('the project is checked', run);
      Then('there is no "component-code-present" finding', () => {
        expect(findings('component-code-present')).toEqual([]);
      });
    });
  });
});

test('ignores quoted and commented references and reads style elements', async () => {
  const root = makeProject({
    'design/swash.json': '{}',
    'design/tokens/color.json': color,
    'index.html':
      '<style>.a { content: "var(--color-fake)"; color: /* var(--color-fake) */ var(--color-brand); }</style>',
  });
  const verdict = await check({}, { files: await openProject(root), rules, media: [] });
  const found = verdict.findings.filter((f) => f.ruleId === 'token-variable-known');
  expect(found).toHaveLength(1);
  expect(found[0]?.observed).toBe('var(--color-brand)');
  expect(found[0]?.location).toEqual({ file: 'index.html', line: 1, column: 74 });
});
