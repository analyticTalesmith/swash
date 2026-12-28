// Steps adapted from ../prism tests/features/resolve-rule-layers.test.ts at e84c223: the design folder is
// validated by the validate-design tool instead of Prism's whole check.
import path from 'node:path';
import { describeFeature, loadFeature } from '@amiceli/vitest-cucumber';
import { expect } from 'vitest';
import { loadRules, resolveRules, shippedRulesDir, type Rule } from '../../src';
import { makeProject, problemAt, REPO, validate, type Validation } from '../support';

const feature = await loadFeature(path.join(REPO, 'specs/features/resolve-rule-layers.feature'));
const shipped = await loadRules(shippedRulesDir(), 'shipped');

const SETTINGS = { 'design/swash.json': '{}' };

function newRule(id: string, lines: string[]): Record<string, string> {
  return { [`design/rules/${id}.yaml`]: [`id: ${id}`, ...lines, ''].join('\n') };
}

const BAD_OVERRIDES: Record<string, string> = {
  'the tier is changed to "style"': 'tier: style',
  'the detectors are replaced': 'detectors: []',
  'a param "maximumRem" is added': 'params:\n  maximumRem: 2',
  'a param "toString" is added': 'params:\n  toString: 1',
  'a param "__proto__" is added': 'params:\n  __proto__: { minimumRem: 0.1 }',
  'the minimum is the text "one"': 'params:\n  minimumRem: one',
  'the minimum is not a number (.nan)': 'params:\n  minimumRem: .nan',
  'the allowed units are a single text': 'params:\n  allowedUnits: rem',
};

const FLOOR_RULE = [
  'tier: floor',
  'statement: Taps land on large targets.',
  'guidance: Make every target large enough to tap.',
  'why: Small targets are missed.',
  'params:',
  '  minimumPx: 48',
];

describeFeature(feature, ({ Scenario, Rule }) => {
  Scenario('replaces-the-guidance-of-an-overridden-rule', ({ Given, When, Then, And }) => {
    let effective: Rule | undefined;
    let resolved: Rule[] = [];
    const guidance = 'Set body text at 1rem or larger, from the type scale.';
    Given(
      'the shipped rules and a rule layer file that changes only the guidance of "text-size-relative"',
      () => undefined,
    );
    When('the layers are resolved', () => {
      resolved = resolveRules(shipped, [{ id: 'text-size-relative', guidance }]);
      effective = resolved.find((r) => r.record.id === 'text-size-relative');
    });
    Then(
      'the effective "text-size-relative" has the project\'s guidance and the shipped params',
      () => {
        const original = shipped.find((r) => r.record.id === 'text-size-relative');
        expect(effective?.record.guidance).toBe(guidance);
        expect(effective?.record.params).toEqual(original?.record.params);
        expect(resolved).toHaveLength(shipped.length);
      },
    );
    And('it comes from the "project" layer', () => {
      expect(effective?.layer).toBe('project');
    });
  });

  Rule('Floors only tighten', ({ RuleScenario, RuleScenarioOutline }) => {
    RuleScenarioOutline('refuses-a-loosened-floor', ({ Given, When, Then, And }, variables) => {
      let root = '';
      let message = '';
      let result: Validation;
      Given('a rule layer file for "<rule>" setting <param> to <value>', () => {
        const { rule, param, value } = variables as Record<string, string>;
        root = makeProject({
          ...SETTINGS,
          [`design/rules/${rule}.yaml`]: `id: ${rule}\nparams:\n  ${param}: ${value}\n`,
        });
      });
      When('the design folder is validated', async () => {
        result = await validate(root);
      });
      Then('it fails with a problem in "design/rules/<rule>.yaml" at "<field>"', () => {
        const { rule, field } = variables as Record<string, string>;
        message = problemAt(result, `design/rules/${rule}.yaml`, field ?? '');
      });
      And('the problem message says it loosens the floor rule', () => {
        expect(message).toContain('loosens the floor rule');
      });
    });

    RuleScenario('accepts-an-equal-value-as-tight-enough', ({ Given, When, Then }) => {
      let root = '';
      let result: Validation;
      Given('a rule layer file for "touch-target-minimum" setting minimumPx to 24', () => {
        root = makeProject({
          ...SETTINGS,
          'design/rules/touch-target-minimum.yaml':
            'id: touch-target-minimum\nparams:\n  minimumPx: 24\n',
        });
      });
      When('the design folder is validated', async () => {
        result = await validate(root);
      });
      Then('the validation succeeds, with "touch-target-minimum" from the "project" layer', () => {
        expect(result.valid, JSON.stringify(result)).toBe(true);
        if (!result.valid) return;
        expect(result.read).toContainEqual({
          file: 'design/rules/touch-target-minimum.yaml',
          format: 'rule-layer',
        });
        expect(result.rules.find((r) => r.id === 'touch-target-minimum')?.layer).toBe('project');
      });
    });
  });

  Rule(
    'An override changes only params, guidance and off',
    ({ RuleScenario, RuleScenarioOutline }) => {
      RuleScenarioOutline(
        'names-the-file-and-field-of-a-bad-override',
        ({ Given, When, Then }, variables) => {
          let root = '';
          let result: Validation;
          Given('a rule layer file for "text-size-relative" where <problem>', () => {
            const { problem } = variables as Record<string, string>;
            root = makeProject({
              ...SETTINGS,
              'design/rules/text-size-relative.yaml': `id: text-size-relative\n${BAD_OVERRIDES[problem ?? ''] ?? ''}\n`,
            });
          });
          When('the design folder is validated', async () => {
            result = await validate(root);
          });
          Then(
            'it fails with a problem in "design/rules/text-size-relative.yaml" at "<field>" saying "<message>"',
            () => {
              const { field, message } = variables as Record<string, string>;
              expect(
                problemAt(result, 'design/rules/text-size-relative.yaml', field ?? ''),
              ).toContain(message);
            },
          );
        },
      );

      RuleScenario('refuses-a-new-rule-that-names-an-unknown-detector', ({ Given, When, Then }) => {
        let root = '';
        let result: Validation;
        Given('a new rule layer file whose first detector is "css-colour-magic"', () => {
          root = makeProject({
            ...SETTINGS,
            ...newRule('no-magic-colour', [
              'tier: guard',
              'statement: Colours come from the tokens.',
              'guidance: Use a colour token.',
              'why: One home per colour.',
              'params: {}',
              'detectors:',
              '  - { id: css-colour-magic, kind: static, formats: [css] }',
              'exceptions: with-reason',
            ]),
          });
        });
        When('the design folder is validated', async () => {
          result = await validate(root);
        });
        Then('it fails with a problem in its file at "detectors.0.id"', () => {
          problemAt(result, 'design/rules/no-magic-colour.yaml', 'detectors.0.id');
        });
      });

      RuleScenario(
        'refuses-a-new-rule-whose-detector-cannot-use-its-params',
        ({ Given, When, Then }) => {
          let root = '';
          let result: Validation;
          Given(
            'a new rule layer file using the detector "css-font-size-unit" with no params',
            () => {
              root = makeProject({
                ...SETTINGS,
                ...newRule('my-px', [
                  'tier: guard',
                  'statement: Text sizes avoid px.',
                  'guidance: Use rem for text sizes.',
                  'why: Readers resize text.',
                  'params: {}',
                  'detectors:',
                  '  - { id: css-font-size-unit, kind: static, formats: [css] }',
                  'exceptions: with-reason',
                ]),
              });
            },
          );
          When('the design folder is validated', async () => {
            result = await validate(root);
          });
          Then(
            'it fails with a problem in its file at "params.minimumRem" saying "is required by css-font-size-unit"',
            () => {
              expect(problemAt(result, 'design/rules/my-px.yaml', 'params.minimumRem')).toBe(
                'is required by css-font-size-unit',
              );
            },
          );
        },
      );

      RuleScenario(
        'refuses-a-stricter-direction-that-does-not-fit-its-param',
        ({ Given, When, Then }) => {
          let root = '';
          let result: Validation;
          Given(
            'a new rule layer file for a floor rule whose number param "minimumPx" is stricter when "fewer"',
            () => {
              root = makeProject({
                ...SETTINGS,
                ...newRule('tap-size', [
                  ...FLOOR_RULE,
                  'stricter:',
                  '  minimumPx: fewer',
                  'detectors: []',
                  'exceptions: never',
                ]),
              });
            },
          );
          When('the design folder is validated', async () => {
            result = await validate(root);
          });
          Then('it fails with a problem in its file at "stricter.minimumPx"', () => {
            problemAt(result, 'design/rules/tap-size.yaml', 'stricter.minimumPx');
          });
        },
      );

      RuleScenario(
        'refuses-a-new-floor-rule-without-a-stricter-direction-for-each-param',
        ({ Given, When, Then }) => {
          let root = '';
          let result: Validation;
          Given(
            'a new rule layer file for a floor rule with a param "minimumPx" and no stricter field',
            () => {
              root = makeProject({
                ...SETTINGS,
                ...newRule('tap-size', [...FLOOR_RULE, 'detectors: []', 'exceptions: never']),
              });
            },
          );
          When('the design folder is validated', async () => {
            result = await validate(root);
          });
          Then('it fails with a problem in its file at "stricter"', () => {
            problemAt(result, 'design/rules/tap-size.yaml', 'stricter');
          });
        },
      );
    },
  );

  Rule('A style or guard rule can be switched off with a reason', ({ RuleScenario }) => {
    RuleScenario('refuses-switching-off-a-floor', ({ Given, When, Then }) => {
      let root = '';
      let result: Validation;
      Given(
        'a rule layer file switching off "text-size-relative" because "We like small text"',
        () => {
          root = makeProject({
            ...SETTINGS,
            'design/rules/text-size-relative.yaml':
              'id: text-size-relative\noff: We like small text\n',
          });
        },
      );
      When('the design folder is validated', async () => {
        result = await validate(root);
      });
      Then(
        'it fails with a problem in "design/rules/text-size-relative.yaml" at "off" saying "is a floor rule, which cannot be switched off"',
        () => {
          expect(problemAt(result, 'design/rules/text-size-relative.yaml', 'off')).toContain(
            'is a floor rule, which cannot be switched off',
          );
        },
      );
    });

    RuleScenario('refuses-switching-off-without-a-reason', ({ Given, When, Then }) => {
      let root = '';
      let result: Validation;
      Given('a rule layer file for "gradient-text" whose off field is true', () => {
        root = makeProject({
          ...SETTINGS,
          'design/rules/gradient-text.yaml': 'id: gradient-text\noff: true\n',
        });
      });
      When('the design folder is validated', async () => {
        result = await validate(root);
      });
      Then(
        'it fails with a problem in "design/rules/gradient-text.yaml" at "off" saying "must be text"',
        () => {
          expect(problemAt(result, 'design/rules/gradient-text.yaml', 'off')).toContain(
            'must be text',
          );
        },
      );
    });
  });
});
