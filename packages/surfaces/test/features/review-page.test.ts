// From ../prism tests/features/review-page.test.ts at e84c223, with the copies written by the board tool and the
// check run by the checks module's tool; Prism's tests of the inbox file are the inbox rule's scenarios here. The
// rules that need a real browser run in review-page-in-a-browser.test.ts.
import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { describeFeature, loadFeatureFromText } from '@amiceli/vitest-cucumber';
import type { Verdict } from '@swash/checks';
import { DesignFolderError } from '@swash/design';
import { expect } from 'vitest';
import { checkProject, copySample, makeProject, REPO, writeBoard } from '../support';

const source = readFileSync(path.join(REPO, 'specs/features/review-page.feature'), 'utf8');
const feature = loadFeatureFromText(
  source.slice(0, source.indexOf('  Rule: The review copy works')) +
    source.slice(
      source.indexOf('  Rule: Saved notes wait in the inbox'),
      source.indexOf('  Rule: The review copy saves notes'),
    ),
);

const inboxFile = 'design/feedback/inbox/review-sample-20261204-152007.json';
const inbox = {
  artifact: 'sample',
  saved: '2026-12-04T15:20:07',
  notes: [
    { element: 'hero', width: 390, note: 'First' },
    { element: 'hero', width: 800, note: 'Second' },
  ],
};
const first = inbox.notes[0];
const bad: Record<string, unknown> = {
  'the artifact differs from the file name': { ...inbox, artifact: 'other' },
  'there are no notes': { ...inbox, notes: [] },
  "a note's words are blank": { ...inbox, notes: [{ ...first, note: ' ' }] },
  "a note's width is not a whole number": { ...inbox, notes: [{ ...first, width: 1.5 }] },
  'there is an unknown field "priority"': { ...inbox, priority: 1 },
  'a note gives both element and elements': {
    ...inbox,
    notes: [{ ...first, elements: ['hero', 'footer'] }],
  },
  'a note quotes words and gives an area': {
    ...inbox,
    notes: [{ ...first, quote: 'words', area: { x: 0, y: 0, width: 10, height: 10 } }],
  },
  "a note's area is wider than 100 percent": {
    ...inbox,
    notes: [{ ...first, area: { x: 80, y: 0, width: 40, height: 10 } }],
  },
};

describeFeature(feature, ({ Rule }) => {
  Rule('The board writes a review copy of each artifact', ({ RuleScenario }) => {
    let root = '';
    const run = async () => {
      await writeBoard(root);
    };
    RuleScenario(
      'writes-a-review-copy-of-each-artifact-with-the-board',
      ({ Given, When, Then, And }) => {
        Given('a project with tokens and two artifacts in design/work', () => {
          root = copySample('web-landing');
          const file = path.join(root, 'design/work/direction-biophilic/index.html');
          writeFileSync(
            file,
            readFileSync(file, 'utf8').replace('</head>', '<link href="local.css"></head>'),
          );
        });
        When('the board is written', run);
        Then('each artifact has a review copy in "design/board/review/" named by its id', () => {
          for (const id of ['direction-biophilic', 'direction-japandi'])
            expect(existsSync(path.join(root, `design/board/review/${id}.html`))).toBe(true);
        });
        And(
          "each copy holds the artifact's markup with its relative addresses rebased, the review panel and the tune panel, each with one inline script",
          () => {
            const copy = readFileSync(
              path.join(root, 'design/board/review/direction-biophilic.html'),
              'utf8',
            );
            expect(copy).toContain('../../work/direction-biophilic/');
            expect(copy).toContain('Review notes');
            expect(copy.match(/<script>/g)).toHaveLength(2);
            expect(copy).toContain('<aside id="swash-tune" popover="manual"');
          },
        );
        And('the board links "Review" to each copy', () => {
          const board = readFileSync(path.join(root, 'design/board/index.html'), 'utf8');
          for (const id of ['direction-biophilic', 'direction-japandi'])
            expect(board).toContain(`href="review/${id}.html">Review</a>`);
        });
      },
    );
    RuleScenario(
      'reports-a-stale-review-copy-and-removes-one-whose-artifact-is-gone',
      ({ Given, When, Then }) => {
        const id = 'direction-biophilic';
        Given('a project with an artifact and a written board', async () => {
          root = copySample('web-landing');
          await run();
        });
        When("the artifact's markup changes and the project is checked", () => {
          const file = path.join(root, `design/work/${id}/index.html`);
          writeFileSync(file, readFileSync(file, 'utf8') + '<!-- changed -->');
        });
        Then('"generated-files-current" reports its review copy as stale', async () => {
          const result = await checkProject(root);
          expect(
            result.findings.some(
              (f) =>
                f.ruleId === 'generated-files-current' &&
                'file' in f.location &&
                f.location.file === `design/board/review/${id}.html` &&
                f.message.includes('stale'),
            ),
          ).toBe(true);
        });
        When('the artifact is deleted and the board is written', async () => {
          rmSync(path.join(root, `design/work/${id}`), { recursive: true });
          await run();
        });
        Then('its review copy is removed', () => {
          expect(existsSync(path.join(root, `design/board/review/${id}.html`))).toBe(false);
        });
      },
    );
  });
  Rule(
    'Saved notes wait in the inbox until they are records',
    ({ RuleScenario, RuleScenarioOutline }) => {
      let root = '';
      let verdict: Verdict | undefined;
      let error: unknown;
      const run = async () => {
        try {
          verdict = await checkProject(root);
          error = undefined;
        } catch (e) {
          verdict = undefined;
          error = e;
        }
      };
      const project = (extra: Record<string, string>) =>
        makeProject({ 'design/swash.json': '{}', ...extra });
      RuleScenario(
        'reports-each-review-notes-file-waiting-in-the-inbox',
        ({ Given, When, Then }) => {
          Given(
            'a project with a review notes file in "design/feedback/inbox/" holding two notes',
            () => {
              root = project({ [inboxFile]: JSON.stringify(inbox) });
            },
          );
          When('the project is checked', run);
          Then(
            '"feedback-inbox-empty" reports that file as having 2 review notes not yet written as feedback records',
            () => {
              expect(verdict?.findings).toContainEqual(
                expect.objectContaining({
                  ruleId: 'feedback-inbox-empty',
                  observed: inboxFile,
                  location: { file: inboxFile, line: 1, column: 1 },
                  message: 'has 2 review notes not yet written as feedback records',
                }),
              );
            },
          );
        },
      );
      RuleScenarioOutline(
        'names-the-file-and-field-of-a-bad-review-notes-file',
        ({ Given, When, Then }, variables) => {
          const v = variables as Record<string, string>;
          Given('a review notes file in the inbox where <problem>', () => {
            root = project({ [inboxFile]: JSON.stringify(bad[v.problem ?? '']) });
          });
          When('the project is checked', run);
          Then('it fails with a problem in that file at "<field>"', () => {
            expect(error).toBeInstanceOf(DesignFolderError);
            expect((error as DesignFolderError).problems).toContainEqual(
              expect.objectContaining({ file: inboxFile, field: v.field }),
            );
          });
        },
      );
      RuleScenario('skips-another-file-in-the-inbox', ({ Given, When, Then }) => {
        Given('a project with a file "design/feedback/inbox/readme.txt"', () => {
          root = project({ 'design/feedback/inbox/readme.txt': 'hello' });
        });
        When('the project is checked', run);
        Then('the coverage skips it as "not a review notes file"', () => {
          expect(verdict?.coverage.skipped).toContainEqual({
            file: 'design/feedback/inbox/readme.txt',
            reason: 'not a review notes file',
          });
        });
      });
    },
  );
});
