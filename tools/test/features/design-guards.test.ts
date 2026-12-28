import path from 'node:path';
import { describeFeature, loadFeature } from '@amiceli/vitest-cucumber';
import { expect } from 'vitest';
import { checkPlugin, readPluginFiles } from '../../plugin-check/lib.mjs';

const REPO = path.resolve(import.meta.dirname, '../../..');
const feature = await loadFeature(path.join(REPO, 'specs/features/design-guards.feature'));

describeFeature(
  feature,
  ({ Scenario }) => {
    Scenario('ships-the-skill-and-reads-the-map', ({ Given, When, Then }) => {
      let files: Record<string, string> = {};
      let problems: string[] = [];
      Given("the plugin's skills", () => {
        files = readPluginFiles(path.join(REPO, 'plugin'));
      });
      When('the plugin is checked', () => {
        problems = checkPlugin(files);
      });
      Then(
        'the guards skill is offered by the start skill and the build skill reads the project map first',
        () => {
          expect(problems).toEqual([]);
          expect(files['skills/design-guards/SKILL.md']).toBeDefined();
          expect(files['skills/design-start/SKILL.md']).toContain('../design-guards/SKILL.md');
          expect(files['skills/design-build/SKILL.md']).toContain('design/project-map.md');
        },
      );
    });
  },
  // The acceptance scenarios are the owner's read of samples.
  { excludeTags: ['acceptance'] },
);
