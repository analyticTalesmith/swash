// The context tool's answer marks a decision another note replaced. Each scenario asks for the "button" component,
// whose entry file the decision notes name, through the tool's public run.
import path from 'node:path';
import { describeFeature, loadFeature } from '@amiceli/vitest-cucumber';
import { expect, test } from 'vitest';
import { contextTool, type context } from '../../src';
import { makeProject, REPO, run } from '../support';

const feature = await loadFeature(
  path.join(REPO, 'specs/features/context-marks-replaced-decisions.feature'),
);

type ContextAnswer = Awaited<ReturnType<typeof context>>;

const BUTTON_FILE = 'design/components/button.md';

// The notes share a date, so without the marking the answer would list them by id: a, then b, then c.
function note(id: string, supersedes?: string, date = '2026-12-01'): string {
  return [
    '---',
    `id: ${id}`,
    `date: ${date}`,
    `decision: Decided ${id}.`,
    'reasonType: preference',
    'considered: []',
    `files: [${BUTTON_FILE}]`,
    ...(supersedes ? [`supersedes: ${supersedes}`] : []),
    '---',
    '',
    `Because of ${id}.`,
    '',
  ].join('\n');
}

function project(notes: Record<string, string>): string {
  return makeProject({
    'design/swash.json': JSON.stringify({ orgPrefix: 'acme' }),
    [BUTTON_FILE]: '---\nid: button\ncode: src/components/ui/button.tsx\nstates: [default]\n---\n',
    ...Object.fromEntries(
      Object.entries(notes).map(([id, text]) => [`design/decisions/${id}.md`, text]),
    ),
  });
}

async function decisionsFor(root: string) {
  const answer = await run<ContextAnswer>(contextTool, { id: 'button' }, root);
  const found = answer.components[0];
  if (found === undefined) throw new Error('no component in the answer');
  return found.decisions;
}

describeFeature(feature, ({ Scenario }) => {
  let root = '';
  let decisions: Awaited<ReturnType<typeof decisionsFor>> = [];

  Scenario('marks-a-replaced-decision-in-the-context-answer', ({ Given, When, Then }) => {
    Given('decision note B supersedes decision note A, and both touch the same file', () => {
      root = project({ 'note-a': note('note-a'), 'note-b': note('note-b', 'note-a') });
    });
    When('the context tool is asked about that file', async () => {
      decisions = await decisionsFor(root);
    });
    Then('A carries replacedBy "B", B carries no replacedBy, and B is listed before A', () => {
      expect(decisions.map((d) => [d.id, d.replacedBy])).toEqual([
        ['note-b', undefined],
        ['note-a', 'note-b'],
      ]);
      expect(decisions[0]).not.toHaveProperty('replacedBy');
    });
  });

  Scenario('points-a-replaced-decision-at-the-end-of-its-chain', ({ Given, When, Then }) => {
    Given('note C supersedes note B, which supersedes note A, all touching the same file', () => {
      root = project({
        'note-a': note('note-a'),
        'note-b': note('note-b', 'note-a'),
        'note-c': note('note-c', 'note-b'),
      });
    });
    When('the context tool is asked about that file', async () => {
      decisions = await decisionsFor(root);
    });
    Then('A and B both carry replacedBy "C"', () => {
      expect(decisions.map((d) => [d.id, d.replacedBy])).toEqual([
        ['note-c', undefined],
        ['note-a', 'note-c'],
        ['note-b', 'note-c'],
      ]);
    });
  });

  Scenario('leaves-decisions-nothing-replaces-unmarked', ({ Given, When, Then }) => {
    Given('decision notes that supersede nothing and are superseded by nothing', () => {
      root = project({
        'note-a': note('note-a', undefined, '2026-11-01'),
        'note-b': note('note-b', undefined, '2026-12-01'),
        'note-c': note('note-c', undefined, '2026-12-01'),
      });
    });
    When('the context tool is asked about their files', async () => {
      decisions = await decisionsFor(root);
    });
    Then('none carries replacedBy and the answer is as before', () => {
      // As before: newest first, then by id, with exactly the fields the answer always had.
      expect(decisions).toEqual(
        [
          ['note-b', '2026-12-01'],
          ['note-c', '2026-12-01'],
          ['note-a', '2026-11-01'],
        ].map(([id, date]) => ({
          id,
          file: `design/decisions/${id}.md`,
          date,
          decision: `Decided ${id}.`,
          reasonType: 'preference',
          why: `Because of ${id}.`,
        })),
      );
      for (const d of decisions) expect(Object.keys(d)).not.toContain('replacedBy');
    });
  });
});

// The Spec's "listed after the current ones" holds when context is asked by a job too, the way the build, deck
// and social-image skills ask; the scenarios above ask by id.
test('lists a replaced decision after the current one when asked by a job', async () => {
  const root = project({
    'note-a': note('note-a').replace('Decided note-a.', 'Decided note-a, a teal primary action.'),
    // The replacement matches fewer of the job's words, so only the marking puts it first.
    'note-b': note('note-b', 'note-a').replace(
      'Decided note-b.',
      'Decided note-b, a violet primary.',
    ),
  });
  const answer = await run<ContextAnswer>(contextTool, { job: 'teal primary action' }, root);
  expect(answer.decisions.map((d) => [d.id, d.replacedBy])).toEqual([
    ['note-b', undefined],
    ['note-a', 'note-b'],
  ]);
});
