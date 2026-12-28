import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describeFeature, loadFeature } from '@amiceli/vitest-cucumber';
import { expect } from 'vitest';

const REPO = path.resolve(import.meta.dirname, '../../..');
const feature = await loadFeature(path.join(REPO, 'specs/features/one-run.feature'));
const skill = (name: string) =>
  readFileSync(path.join(REPO, `plugin/skills/${name}/SKILL.md`), 'utf8').replace(/\r\n/g, '\n');

const STAGES = [
  'design-package',
  'design-brand-kit',
  'design-layouts',
  'design-directions',
  'design-figures',
  'design-explainer',
  'design-adopt',
  'design-system',
  'design-build',
  'design-deck',
  'design-social-image',
  'design-video',
  'design-revise',
  'design-document',
  'design-logo',
];

// The run plan is the start skill's section "Run the request": the text a scenario reads.
const runPlan = () => {
  const start = skill('design-start');
  const from = start.indexOf('## Run the request');
  expect(from, 'a "Run the request" section').toBeGreaterThanOrEqual(0);
  const next = start.indexOf('\n## ', from + 1);
  return start.slice(from, next === -1 ? undefined : next).replace(/\s+/g, ' ');
};

describeFeature(
  feature,
  ({ Scenario }) => {
    Scenario('plans-only-the-stages-the-request-needs', ({ Given, When, Then }) => {
      let text = '';
      Given('a project with an accepted brief and system', () => {
        text = runPlan();
      });
      When('the request is "a social image for our launch"', () => {
        // The skill is read, not run: see the feature's description.
      });
      Then('the plan lists only the social-image stage', () => {
        expect(text).toMatch(/what `design\/` already holds/);
        expect(text).toMatch(/one short list/);
        expect(text).toMatch(/only when the person wants to compare\. A project/);
        expect(text).toMatch(
          /accepted brief and system[^.]*social image[^.]*the social-image stage alone/s,
        );
      });
    });

    Scenario('stops-only-where-a-choice-is-the-persons', ({ Given, When, Then, And }) => {
      let text = '';
      Given("the start skill's run plan", () => {
        text = runPlan();
      });
      When('it says where the run waits for the person', () => {
        expect(text).toMatch(/waits for the person/);
      });
      Then(
        'it names accepting the brief, accepting the system, and picking a layout or direction when those stages run',
        () => {
          expect(text).toMatch(/accepting the brief/);
          expect(text).toMatch(/accepting the system/);
          expect(text).toMatch(/picking a layout or a direction/);
        },
      );
      And(
        'each stop shows the options with Claude\'s recommendation, so a plain "yes" moves on',
        () => {
          expect(text).toMatch(/recommendation/);
          expect(text).toMatch(/plain "yes"/);
        },
      );
    });

    Scenario('leaves-the-system-unaccepted-in-an-unattended-run', ({ Given, When, Then, And }) => {
      let text = '';
      Given('an empty project and the request "just make me a pitch deck, no questions"', () => {
        text = runPlan();
      });
      When('the run finishes', () => {
        expect(text).toMatch(/asks for no stops/);
      });
      Then('the system is a proposal in design/work/, not accepted', () => {
        expect(text).toMatch(/proposal in `design\/work\/`/);
        expect(text).toMatch(/not call `apply`/);
        expect(text).toMatch(/labelled a draft/);
        expect(text).toMatch(/stays unconfirmed/);
      });
      And('the result lists each choice Claude made for the person', () => {
        expect(text).toMatch(/every choice you made for them/);
        expect(text).toMatch(/how to change/);
      });
    });

    Scenario('does-not-take-a-check-passing-as-acceptance', ({ Given, When, Then }) => {
      let text = '';
      Given('a run waiting at the system stop', () => {
        text = runPlan();
      });
      When('the checks pass and the person has not answered', () => {
        // The skill is read, not run.
      });
      Then('the system is not accepted and the run waits', () => {
        expect(text).toMatch(/Passing checks are not the person's yes/);
        expect(text).toMatch(/the system is not accepted, and the run waits/);
      });
    });

    Scenario(
      'ends-every-run-with-checks-a-fix-pass-and-what-was-not-checked',
      ({ Given, When, Then, And }) => {
        let text = '';
        Given("the start skill's run plan", () => {
          text = runPlan();
        });
        When('it says how a run finishes', () => {
          expect(text).toMatch(/Every run ends/);
        });
        Then("it runs the medium's checks and one render-and-fix pass", () => {
          expect(text).toMatch(/medium's checks/);
          expect(text).toMatch(/one render-and-fix pass/);
        });
        And('the result says what the checks did not cover', () => {
          expect(text).toMatch(/what the checks did not cover/);
        });
      },
    );

    Scenario('each-stage-skill-says-how-to-return-to-the-run', ({ Given, When, Then }) => {
      let names: string[] = [];
      Given("the plugin's stage and medium skills", () => {
        names = STAGES;
      });
      When('a stage was started by the run', () => {
        // The skill is read, not run.
      });
      Then('each skill has one line sending the person back to the run in the start skill', () => {
        for (const name of names) {
          const lines = skill(name)
            .split('\n')
            .filter((l) => l.includes('"Run the request"'));
          expect(lines, name).toHaveLength(1);
          expect(lines[0], name).toContain('](../design-start/SKILL.md)');
        }
      });
    });
  },
  // builds-a-checked-page-from-a-vague-request is a real plugin run, proved by a paid eval.
  { excludeTags: ['acceptance'] },
);
