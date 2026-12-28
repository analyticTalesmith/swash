// Steps adapted from ../prism tests/features/context-work-and-gaps.test.ts at e84c223, with small projects in
// place of Prism's examples/web-landing and examples/app-settings.
import path from 'node:path';
import { describeFeature, loadFeature } from '@amiceli/vitest-cucumber';
import { expect } from 'vitest';
import { context, contextTool } from '../../src';
import { makeProject, REPO, run } from '../support';

const feature = await loadFeature(path.join(REPO, 'specs/features/context-work-and-gaps.feature'));
type ContextAnswer = Awaited<ReturnType<typeof context>>;
const ask = (root: string, input: Record<string, unknown>) =>
  run<ContextAnswer>(contextTool, input, root);

function feedback(id: string, date: string, status: string, note: string): string {
  return [
    '---',
    `id: ${id}`,
    `date: ${date}`,
    `status: ${status}`,
    ...(status === 'accepted' ? [`accepted: ${date}`] : []),
    'target: { route: /settings.html, selector: .danger-zone }',
    '---',
    '',
    '## Note',
    '',
    note,
    '',
    ...(status === 'open' ? [] : ['## Change', '', 'Changed as asked.', '']),
  ].join('\n');
}

describeFeature(feature, ({ Scenario }) => {
  Scenario('finds-decisions-and-feedback-by-job', ({ Given, When, Then }) => {
    let root = '';
    let decision: ContextAnswer;
    let found: ContextAnswer;
    Given(
      "a project with a decision note on the home page's layout and an open feedback note on removing every member",
      () => {
        root = makeProject({
          'design/swash.json': '{}',
          'design/decisions/layout-ask-with-proof.md': [
            '---',
            'id: layout-ask-with-proof',
            'date: 2026-12-03',
            'decision: The home page uses the layout that puts the ask beside its proof.',
            'reasonType: preference',
            'considered:',
            '  - option: steps then the ask',
            '    whyLost: The button never reaches the first screen.',
            'files: [design/brand/brief.md]',
            '---',
            '',
            'A ready reader can act on the first screen.',
            '',
          ].join('\n'),
          'design/decisions/spacing-scale.md': [
            '---',
            'id: spacing-scale',
            'date: 2026-12-01',
            'decision: Space steps of 4px.',
            'reasonType: preference',
            'considered: []',
            'files: [design/tokens/space.json]',
            '---',
            '',
            'Even rhythm.',
            '',
          ].join('\n'),
          'design/feedback/remove-every-member.md': feedback(
            'remove-every-member',
            '2026-12-03',
            'open',
            'Removing every member is permanent; should it confirm like deleting does?',
          ),
        });
      },
    );
    When(
      'context searches the project by the jobs "why this layout for the home page" and "remove every member"',
      async () => {
        decision = await ask(root, { job: 'why this layout for the home page' });
        found = await ask(root, { job: 'remove every member' });
      },
    );
    Then('it finds the layout decision and the matching open note', () => {
      expect(decision.decisions[0]?.id).toBe('layout-ask-with-proof');
      expect(found.notes.map((n) => n.id)).toContain('remove-every-member');
    });
  });

  Scenario('lists-work-in-flight', ({ Given, When, Then }) => {
    let root = '';
    let answer: ContextAnswer;
    Given('a project with an open, a changed and an accepted feedback note', () => {
      root = makeProject({
        'design/swash.json': '{}',
        'design/feedback/who-sees-it.md': feedback('who-sees-it', '2026-12-01', 'open', 'Who?'),
        'design/feedback/remove-every-member.md': feedback(
          'remove-every-member',
          '2026-12-03',
          'changed',
          'Confirm it.',
        ),
        'design/feedback/old-heading.md': feedback(
          'old-heading',
          '2026-12-04',
          'accepted',
          'Done.',
        ),
      });
    });
    When('context lists work in flight', async () => {
      answer = await ask(root, { inFlight: true });
    });
    Then('it lists the two unfinished notes, newest first', () => {
      expect(answer.notes.map((n) => n.id)).toEqual(['remove-every-member', 'who-sees-it']);
    });
  });

  Scenario('reports-new-completeness-gaps', ({ When, Then }) => {
    let component: ContextAnswer;
    let job: ContextAnswer;
    When('context reads a sparse component and token', async () => {
      const root = makeProject({
        'design/swash.json': '{}',
        'design/components/button.md':
          '---\nid: button\nstates: [ready, loading]\n---\n## Use it for\nAction\n## Do not use it for\nUse `missing`\n',
        'design/tokens/color.json': JSON.stringify({
          color: {
            action: { $type: 'color', $value: { colorSpace: 'oklch', components: [1, 0, 0] } },
          },
        }),
      });
      component = await ask(root, { id: 'button' });
      job = await ask(root, { job: 'action' });
    });
    Then('it reports state, contract, reference, token and brief gaps', () => {
      expect(component.components[0]?.gaps.map((g) => g.field)).toEqual(
        expect.arrayContaining(['states.0', 'states.1', 'contracts', '(body)']),
      );
      expect(job.tokens[0]?.gaps[0]?.field).toBe('$description');
      expect(job.gaps[0]?.field).toBe('design/brand/brief.md');
    });
  });
});
