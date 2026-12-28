import path from 'node:path';
import { describeFeature, loadFeature } from '@amiceli/vitest-cucumber';
import { expect } from 'vitest';
import { checkPlugin, readPluginFiles } from '../../plugin-check/lib.mjs';

const REPO = path.resolve(import.meta.dirname, '../../..');
const feature = await loadFeature(path.join(REPO, 'specs/features/think-before-the-look.feature'));

describeFeature(
  feature,
  ({ Scenario }) => {
    Scenario('links-the-core-from-every-making-skill', ({ Given, When, Then }) => {
      let files: Record<string, string> = {};
      let problems: string[] = [];
      Given("the plugin's skills that make or change a design", () => {
        files = readPluginFiles(path.join(REPO, 'plugin'));
      });
      When('the plugin is checked', () => {
        problems = checkPlugin(files);
      });
      Then(
        "each one points to the shared core before its own steps, and the core's text lives in that one file",
        () => {
          expect(problems.filter((p) => p.includes('design-thinking core'))).toEqual([]);
        },
      );
    });
  },
  // The acceptance scenarios are the owner's read of samples.
  { excludeTags: ['acceptance'] },
);
