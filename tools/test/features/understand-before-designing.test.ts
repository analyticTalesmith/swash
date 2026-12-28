import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { describeFeature, loadFeature } from '@amiceli/vitest-cucumber';
import { Brief, DesignFolderError, parseFrontMatter, validateDesignTool } from '@swash/design';
import { afterAll, expect } from 'vitest';

const REPO = path.resolve(import.meta.dirname, '../../..');
const feature = await loadFeature(
  path.join(REPO, 'specs/features/understand-before-designing.feature'),
);
const skill = (name: string) =>
  readFileSync(path.join(REPO, `plugin/skills/${name}/SKILL.md`), 'utf8').replace(/\r\n/g, '\n');

/** A skill's section from its heading to the next heading of the same level, on one line. */
function section(name: string, heading: string): string {
  const text = skill(name);
  const from = text.indexOf(`\n${heading}\n`);
  expect(from, `a "${heading}" section in ${name}`).toBeGreaterThanOrEqual(0);
  const level = heading.slice(0, heading.indexOf(' ') + 1);
  const next = text.indexOf(`\n${level}`, from + 1);
  return text.slice(from, next === -1 ? undefined : next).replace(/\s+/g, ' ');
}

/** The start skill's bullet that begins with `**<label>.**`, on one line. */
function bullet(label: string): string {
  const plan = section('design-start', '## Run the request');
  const from = plan.indexOf(`- **${label}.**`);
  expect(from, `a "${label}" step in the run plan`).toBeGreaterThanOrEqual(0);
  const next = plan.indexOf(' - **', from + 1);
  return plan.slice(from, next === -1 ? undefined : next);
}

/** The core's section on stakes and the person's calls, on one line. */
const stakesCore = () => {
  const text = readFileSync(path.join(REPO, 'plugin/skills/design-start/thinking.md'), 'utf8')
    .replace(/\r\n/g, '\n')
    .split('\n## ')
    .find((part) => part.startsWith('Stakes'));
  expect(text, 'a "Stakes" section in the design-thinking core').toBeDefined();
  return (text ?? '').replace(/\s+/g, ' ');
};

/** Validates a design folder holding these files, and returns its problems. */
async function problemsIn(files: Record<string, string>): Promise<string[]> {
  const root = mkdtempSync(path.join(tmpdir(), 'swash-stakes-'));
  made.push(root);
  for (const [file, text] of Object.entries({ 'design/swash.json': '{}', ...files })) {
    mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
    writeFileSync(path.join(root, file), text);
  }
  const tool = validateDesignTool();
  try {
    await tool.run(tool.input.parse({}), root);
    return [];
  } catch (error) {
    if (!(error instanceof DesignFolderError)) throw error;
    return error.problems.map((p) => `${p.field}: ${p.message}`);
  }
}

// The parts of the what, as the brief skill names them (ADR 0022).
const THE_WHAT = [/goal and message/i, /audience/i, /how they will meet it/i, /success/i];

const made: string[] = [];
afterAll(() => {
  for (const folder of made.splice(0)) rmSync(folder, { recursive: true, force: true });
});

describeFeature(
  feature,
  ({ Scenario, Rule }) => {
    Scenario('asks-for-the-what-before-the-style', ({ Given, When, Then }) => {
      let start = '';
      let understand = '';
      Given('a request such as "a landing page for my app" with no brief in the repo', () => {
        start = bullet('Understand first');
      });
      When('design starts', () => {
        // The skills are read, not run: see the feature's description.
        understand = section('design-package', '## Understand first');
      });
      Then(
        'Claude settles the goal, the audience, how they will meet it and what success looks like, or writes each as a stated assumption, before any aesthetic is chosen',
        () => {
          // The run understands before it plans stages, and the brief skill asks the what before anything else.
          const plan = section('design-start', '## Run the request');
          expect(plan.indexOf('- **Understand first.**')).toBeLessThan(plan.indexOf('- **Plan.**'));
          const brief = skill('design-package');
          expect(brief.indexOf('## Understand first')).toBeLessThan(brief.indexOf('## The brief'));
          for (const part of THE_WHAT) {
            expect(start).toMatch(part);
            expect(understand).toMatch(part);
          }
          expect(start).toMatch(/or writes each as a stated assumption/);
          expect(start).toMatch(/before any register, aesthetic, palette or layout is chosen/);
          expect(understand).toMatch(/observable/);
          expect(understand).toMatch(/glanced at, presented, read or used/);
          expect(understand).toMatch(/Choose no register, aesthetic, palette or layout until/);
        },
      );
    });

    Scenario('records-success-and-context-in-the-brief', ({ Given, When, Then }) => {
      let root = '';
      let brief: ReturnType<typeof Brief.parse> | undefined;
      let problems: string[] = [];
      Given('an accepted brief', () => {
        root = mkdtempSync(path.join(tmpdir(), 'swash-brief-'));
        made.push(root);
        mkdirSync(path.join(root, 'design/brand'), { recursive: true });
        writeFileSync(path.join(root, 'design/swash.json'), '{}');
        writeFileSync(
          path.join(root, 'design/brand/brief.md'),
          [
            '---',
            'id: brief',
            'media: [web]',
            'audience: Parents of 11 to 16 year olds looking for a maths tutor, comparing three or four sites in an evening.',
            'job: A parent trusts the tutor enough to book a free first lesson.',
            'context:',
            '  meet: [glance, read]',
            '  device: A phone, from a search result or a school group chat.',
            '  attention: A few seconds to decide to stay, then a careful read of prices and reviews.',
            'success:',
            '  - A parent can say what the tutor teaches and what it costs within ten seconds of arriving.',
            '  - The free first lesson can be booked from the first screen on a phone.',
            '---',
            '',
            'The prose keeps the questions, the answers and each assumption with its reason.',
            '',
          ].join('\n'),
        );
      });
      When('it is read back', async () => {
        // As the next stage reads it: the design folder validated by the tool, then the brief's front matter.
        const tool = validateDesignTool();
        try {
          await tool.run(tool.input.parse({}), root);
        } catch (error) {
          if (!(error instanceof DesignFolderError)) throw error;
          problems = error.problems.map((p) => `${p.field}: ${p.message}`);
        }
        const parsed = parseFrontMatter(
          readFileSync(path.join(root, 'design/brand/brief.md'), 'utf8'),
          'brief',
        );
        const read = 'data' in parsed ? Brief.safeParse(parsed.data) : undefined;
        brief = read?.success ? read.data : undefined;
      });
      Then(
        'it has the goal and message, the audience, the context of use (device, attention, glance, read, use) and success as observable outcomes',
        () => {
          expect(problems).toEqual([]);
          expect(brief?.job).toMatch(/book a free first lesson/);
          expect(brief?.audience).toMatch(/^Parents/);
          expect(brief?.context).toEqual({
            meet: ['glance', 'read'],
            device: 'A phone, from a search result or a school group chat.',
            attention:
              'A few seconds to decide to stay, then a careful read of prices and reviews.',
          });
          expect(brief?.success).toHaveLength(2);
        },
      );
    });

    Scenario('reuses-the-brief-instead-of-asking-again', ({ Given, When, Then }) => {
      let start = '';
      let understand = '';
      Given('a brief already in the repo', () => {
        start = bullet('Understand first');
      });
      When('a second request on the same project starts', () => {
        understand = section('design-package', '## Understand first');
      });
      Then('Claude reads the brief and asks only about what it does not cover', () => {
        for (const text of [start, understand]) {
          expect(text).toMatch(/`design\/brand\/brief\.md`/);
          expect(text).toMatch(/ask only about what it does not cover/);
        }
        expect(understand).toMatch(/add the answers to the brief/);
      });
    });

    Scenario('moves-fast-on-stated-assumptions', ({ Given, When, Then }) => {
      let unattended = '';
      let understand = '';
      Given('a person who says to skip the questions', () => {
        unattended = bullet('Unattended');
      });
      When('design starts', () => {
        understand = section('design-package', '## Understand first');
      });
      Then(
        'Claude writes its assumptions for each part of the what into the brief and goes on',
        () => {
          expect(unattended).toMatch(/an assumption for each part of the what/);
          expect(understand).toMatch(/skip the questions/);
          expect(understand).toMatch(/write an assumption for each part of the what/);
          expect(understand).toMatch(/with the value used and why/);
          expect(understand).toMatch(/go on/);
        },
      );
    });
    Scenario('reads-the-brief-back-when-the-result-is-done', ({ Given, When, Then }) => {
      const MAKERS = ['design-build', 'design-deck', 'design-social-image', 'design-explainer'];
      let done: string[] = [];
      Given('a brief with success outcomes', () => {
        expect(section('design-package', '## The brief')).toMatch(/`success` lists the outcomes/);
      });
      When('a page, a deck, a social image or an explainer is finished', () => {
        done = MAKERS.map((name) => section(name, '## Done when'));
      });
      Then(
        "the report reads back the brief's goal, audience and each success outcome, and says for each how the result meets it or that it was not checked",
        () => {
          for (const [index, text] of done.entries()) {
            expect(text, MAKERS[index]).toMatch(
              /read back the brief's goal, audience and each success outcome/,
            );
            expect(text, MAKERS[index]).toMatch(
              /how the result meets it, or that it was not checked/,
            );
          }
        },
      );
    });

    Rule(
      "The design's depth matches its stakes, and the person makes the calls that shape it (card owner-makes-the-design-calls)",
      ({ RuleScenario }) => {
        const OLDER = { id: 'brief', media: ['web'], audience: 'a', job: 'b' };

        RuleScenario('records-the-stakes-before-the-look', ({ Given, When, Then }) => {
          let start = '';
          let understand = '';
          Given('a request with no brief', () => {
            start = bullet('Understand first');
          });
          When('design starts', () => {
            understand = section('design-package', '## Understand first');
          });
          Then(
            'the brief records the stakes (sketch, product or brand), chosen by the person or written as an assumption with its reason, before any aesthetic is chosen',
            () => {
              for (const stakes of ['sketch', 'product', 'brand'])
                expect(Brief.safeParse({ ...OLDER, stakes }).success, stakes).toBe(true);
              expect(start).toMatch(/stakes/);
              // Asked beside the what, so ahead of the rule that holds the look back.
              const stakes = understand.indexOf('**Stakes:**');
              expect(stakes).toBeGreaterThanOrEqual(0);
              expect(stakes).toBeLessThan(understand.indexOf('Choose no register, aesthetic'));
              expect(understand).toMatch(/is an assumption, written with its reason/);
            },
          );
        });

        RuleScenario('records-each-call-with-its-reason', ({ Given, When, Then }) => {
          let core = '';
          let problems: string[] = [];
          Given('the person has chosen at a shaping call', () => {
            core = stakesCore();
          });
          When('the choice is recorded', async () => {
            problems = await problemsIn({
              'design/decisions/type-sans-and-mono.md': [
                '---',
                'id: type-sans-and-mono',
                'date: 2026-12-23',
                'decision: "Type: a sans, with tabular figures in a mono for amounts."',
                'reasonType: preference',
                'considered:',
                '  - option: One sans in two weights',
                '    whyLost: The amounts would not stand out.',
                'files: []',
                '---',
                '',
                'The person said "take the mono one": they compare amounts all day.',
                '',
              ].join('\n'),
            });
          });
          Then(
            "a decision note in design/decisions/ holds the call, the options, the choice in the person's words and the reason",
            () => {
              expect(problems).toEqual([]);
              expect(core).toMatch(/the call and the choice in `decision`/);
              expect(core).toMatch(/the other options in `considered`/);
              expect(core).toMatch(/the person's words and the reason/);
            },
          );
        });

        RuleScenario('reads-older-briefs-without-stakes', ({ Given, When, Then }) => {
          let older = '';
          let problems: string[] = [];
          Given('a brief written before stakes existed', () => {
            older = `---\n${Object.entries(OLDER)
              .map(([key, value]) => `${key}: ${JSON.stringify(value)}`)
              .join('\n')}\n---\n`;
          });
          When('it is read', async () => {
            problems = await problemsIn({ 'design/brand/brief.md': older });
          });
          Then('it still works, and Claude asks for or assumes the stakes once', () => {
            expect(problems).toEqual([]);
            expect(section('design-package', '## Understand first')).toMatch(
              /A brief with no `stakes` [^.]*ask or assume them once and add them/,
            );
          });
        });
      },
    );

    Rule(
      'A person can show what they like and dislike, and both shape the design (card likes-and-dislikes-shape-the-brief)',
      ({ RuleScenario }) => {
        RuleScenario('records-likes-and-dislikes-with-what-about-them', ({ Given, When, Then }) => {
          const brief = (dislike: object) =>
            [
              '---',
              'id: brief',
              'media: [web]',
              'audience: Commuters who buy a ticket on the platform.',
              'job: A commuter buys the right ticket before the train leaves.',
              'likes:',
              '  - what: a paper train ticket',
              '    why: one fact per line',
              `dislikes: ${JSON.stringify([dislike])}`,
              '---',
              '',
            ].join('\n');
          let given = '';
          let problems: string[] = [];
          let unexplained: string[] = [];
          Given(
            'a brief with a like "a paper train ticket" for "one fact per line" and a dislike "stock photos of smiling teams"',
            () => {
              given = brief({ what: 'stock photos of smiling teams', why: 'they look staged' });
            },
          );
          When('the brief is checked', async () => {
            problems = await problemsIn({ 'design/brand/brief.md': given });
            unexplained = await problemsIn({
              'design/brand/brief.md': brief({ what: 'stock photos of smiling teams' }),
            });
          });
          Then('it is valid, and an entry with no reason is reported by its place', () => {
            expect(problems).toEqual([]);
            expect(unexplained).toEqual([expect.stringMatching(/^dislikes\.0\.why: /)]);
          });
        });
      },
    );

    Rule(
      "The brief names the business goal beside the user's, and the design never tricks anyone (card business-goals-beside-user-goals)",
      ({ RuleScenario }) => {
        RuleScenario(
          'validates-a-brief-with-a-business-goal-and-measure',
          ({ Given, When, Then }) => {
            const BASE = [
              '---',
              'id: brief',
              'media: [web]',
              'audience: Team leads choosing a plan for their group.',
              'job: A team lead picks the right plan without doubt.',
              'context:',
              '  meet: [use]',
              '  device: A laptop at work.',
              '  attention: Focused, comparing plans.',
              'success:',
              '  - A team lead can say which plan fits their group.',
            ];
            const problemsFor = async (lines: string[]) => {
              const root = mkdtempSync(path.join(tmpdir(), 'swash-brief-'));
              made.push(root);
              mkdirSync(path.join(root, 'design/brand'), { recursive: true });
              writeFileSync(path.join(root, 'design/swash.json'), '{}');
              writeFileSync(
                path.join(root, 'design/brand/brief.md'),
                [...lines, '---', ''].join('\n'),
              );
              const tool = validateDesignTool();
              try {
                await tool.run(tool.input.parse({}), root);
                return [];
              } catch (error) {
                if (!(error instanceof DesignFolderError)) throw error;
                return error.problems.map((p) => `${p.field}: ${p.message}`);
              }
            };
            let withBusiness: string[] = [];
            let older: string[] = [];
            Given(
              'a brief with a job, an audience, a context, success outcomes, a business goal and how it is measured',
              () => {},
            );
            When('the design folder is validated', async () => {
              withBusiness = await problemsFor([
                ...BASE,
                'business:',
                '  goal: More teams choose the annual plan.',
                '  measure: The share of new subscriptions that are annual.',
              ]);
              older = await problemsFor(BASE);
            });
            Then(
              'the brief passes, and a brief written before business goals existed still passes unchanged',
              () => {
                expect(withBusiness).toEqual([]);
                expect(older).toEqual([]);
                expect(
                  Brief.safeParse({
                    id: 'brief',
                    media: ['web'],
                    audience: 'a',
                    job: 'b',
                    business: { goal: 'g' },
                  }).success,
                ).toBe(false);
              },
            );
          },
        );

        RuleScenario(
          'states-the-business-and-honesty-rules-in-the-skills',
          ({ Given, When, Then }) => {
            let brief = '';
            let done = '';
            let core = '';
            Given('the brief skill, the done template and the design-thinking core', () => {
              brief =
                section('design-package', '## Understand first') +
                section('design-package', '## The brief');
            });
            When('their text is read', () => {
              done = readFileSync(
                path.join(REPO, 'plugin/skills/design-package/templates/done.md'),
                'utf8',
              ).replace(/\s+/g, ' ');
              core = readFileSync(
                path.join(REPO, 'plugin/skills/design-start/thinking.md'),
                'utf8',
              ).replace(/\s+/g, ' ');
            });
            Then(
              "they ask for the business goal and measure only where there is a business, weigh it against the user's goal, bring a tension to the person, rule out deceptive patterns and read the measure back",
              () => {
                expect(brief).toMatch(/`business` is `goal` and `measure`/);
                expect(brief).toMatch(
                  /personal project or a talk with no business behind it leaves them out/,
                );
                expect(core).toMatch(/add its goal and how it is measured beside the user's job/);
                expect(core).toMatch(/where the two agree and where they pull apart/);
                expect(core).toMatch(/give two or three ways through with their cost to each side/);
                expect(core).toMatch(/false urgency or scarcity/);
                expect(core).toMatch(/confirmshaming/);
                expect(done).toMatch(/business measure/);
              },
            );
          },
        );
      },
    );
  },
  // The acceptance scenarios are the owner's read of samples against a rubric.
  { excludeTags: ['acceptance'] },
);
