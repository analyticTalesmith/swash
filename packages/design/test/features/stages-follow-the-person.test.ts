// The validate-design scenarios of the stages-follow-the-person feature. The board scenario runs in the surfaces
// module's test; the acceptance scenarios are the owner's read of one run.
import path from 'node:path';
import { describeFeature, loadFeature } from '@amiceli/vitest-cucumber';
import { expect } from 'vitest';
import { loadShippedRules, validateDesignTool } from '../../src';
import { makeProject, problemAt, REPO, validate, type Validation } from '../support';

const feature = await loadFeature(
  path.join(REPO, 'specs/features/stages-follow-the-person.feature'),
);
const tool = validateDesignTool();
const SETTINGS = { 'design/swash.json': '{ "media": ["website"] }' };

/** The tool's answer, run as a front door runs it, with `input` parsed by its schema. */
const run = async (root: string, input: object) =>
  (await tool.run(tool.input.parse(input), root)) as Record<string, unknown>;

describeFeature(
  feature,
  ({ Scenario }) => {
    Scenario(
      'returns-only-problems-and-a-count-when-the-design-folder-is-clean',
      ({ Given, When, Then }) => {
        let root = '';
        let result: Record<string, unknown>;
        Given('a design folder with no problems', () => {
          root = makeProject(SETTINGS);
        });
        When('validate-design runs without asking for the rule list', async () => {
          result = await run(root, {});
        });
        Then(
          'it returns a clean result and the count of rules run, without listing each rule',
          async () => {
            expect(result['read']).toEqual([{ file: 'design/swash.json', format: 'swash-json' }]);
            expect(result['rulesRun']).toBe((await loadShippedRules()).length);
            expect(result).not.toHaveProperty('rules');
          },
        );
      },
    );

    Scenario('lists-every-rule-when-asked', ({ Given, When, Then }) => {
      let root = '';
      let result: Record<string, unknown>;
      Given('a design folder', () => {
        root = makeProject(SETTINGS);
      });
      When('validate-design runs and asks for the rule list', async () => {
        result = await run(root, { listRules: true });
      });
      Then('it returns every rule run with its result', async () => {
        const shipped = await loadShippedRules();
        expect(result['rulesRun']).toBe(shipped.length);
        expect(result['rules']).toEqual(
          shipped.map((rule) =>
            expect.objectContaining({
              id: rule.record.id,
              tier: rule.record.tier,
              layer: 'shipped',
            }),
          ),
        );
      });
    });

    Scenario('reports-a-reasons-file-without-its-front-matter', ({ Given, When, Then }) => {
      let root = '';
      let result: Validation;
      Given('a design/reasons.md written as prose with no front matter', () => {
        root = makeProject({
          ...SETTINGS,
          'design/reasons.md': '# Reasons\n\nThe wordmark is a gradient, from the brand.\n',
        });
      });
      When('validate-design runs', async () => {
        result = await validate(root);
      });
      Then('it reports the missing id and defaults with the template to use', () => {
        const message = problemAt(result, 'design/reasons.md', '(file)');
        expect(message).toContain('id: reasons');
        expect(message).toContain('defaults:');
        expect(message).toMatch(/- rule: .*\n?.*source: .*\n?.*reason: /s);
      });
    });
  },
  { excludeTags: ['integration', 'acceptance'] },
);
