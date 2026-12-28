import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describeFeature, loadFeature } from '@amiceli/vitest-cucumber';
import { expect } from 'vitest';

const REPO = path.resolve(import.meta.dirname, '../../..');
const feature = await loadFeature(
  path.join(REPO, 'specs/features/size-the-system-to-the-project.feature'),
);
const skill = (name: string) =>
  readFileSync(path.join(REPO, `plugin/skills/${name}/SKILL.md`), 'utf8')
    .replace(/\r\n/g, '\n')
    .replace(/\s+/g, ' ');

describeFeature(
  feature,
  ({ Scenario }) => {
    Scenario('skills-name-the-levels-and-the-stack-neutrally', ({ Given, Then, And }) => {
      let system = '';
      let build = '';
      Given("the plugin's design-system and design-build skills", () => {
        system = skill('design-system');
        build = skill('design-build');
      });
      Then(
        'design-system names the three system levels and says the level is recorded in design/reasons.md with its reason',
        () => {
          expect(system).toMatch(/themed library/i);
          expect(system).toMatch(/brand kit/i);
          expect(system).toMatch(/growing system/i);
          expect(system).toMatch(/record it in `design\/reasons\.md`/);
        },
      );
      And('design-system says when the token and component maps earn their place', () => {
        expect(system).toMatch(/When the maps earn their place/);
      });
      And(
        'design-build proposes the no-project stack with a reason, and no longer proposes React, Vite, Tailwind and shadcn unconditionally',
        () => {
          expect(build).toMatch(/fits the job and what the person already knows, with the reason/);
          expect(build).not.toMatch(/proposing React with Vite, Tailwind and shadcn/);
        },
      );
    });
  },
  // The other scenarios are the owner's read of samples.
  { excludeTags: ['acceptance'] },
);
