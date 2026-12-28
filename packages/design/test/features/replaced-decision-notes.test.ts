// The validate-design and reading scenarios of the replaced-decision-notes feature. The board scenario runs in
// the surfaces module's test.
import path from 'node:path';
import { describeFeature, loadFeature } from '@amiceli/vitest-cucumber';
import { expect } from 'vitest';
import type { z } from 'zod';
import { DecisionNote, replacements } from '../../src';
import { makeProject, problemsOf, REPO, validate, type Validation } from '../support';

const feature = await loadFeature(
  path.join(REPO, 'specs/features/replaced-decision-notes.feature'),
);

const note = (id: string, supersedes?: string) =>
  [
    '---',
    `id: ${id}`,
    'date: 2026-12-20',
    `decision: Choose ${id}.`,
    'reasonType: preference',
    'considered: []',
    'files: []',
    ...(supersedes ? [`supersedes: ${supersedes}`] : []),
    '---',
    '',
    'It reads as calm.',
    '',
  ].join('\n');
const file = (id: string) => `design/decisions/${id}.md`;

describeFeature(
  feature,
  ({ Scenario }) => {
    Scenario('reports-a-supersedes-that-names-no-note', ({ Given, When, Then }) => {
      let root = '';
      let result: Validation;
      Given('a decision note whose supersedes names an id no note in design/ has', () => {
        root = makeProject({
          'design/swash.json': '{}',
          [file('pick-blue')]: note('pick-blue'),
          [file('pick-teal')]: note('pick-teal', 'pick-green'),
        });
      });
      When('validate-design runs', async () => {
        result = await validate(root);
      });
      Then("it reports the note's file and the missing id", () => {
        expect(problemsOf(result)).toEqual([
          {
            file: file('pick-teal'),
            field: 'supersedes',
            message: 'names "pick-green", but no note in design/decisions/ has that id',
          },
        ]);
      });
    });

    Scenario('reports-two-notes-replacing-the-same-note', ({ Given, When, Then }) => {
      let root = '';
      let result: Validation;
      Given('two decision notes that both supersede the same note', () => {
        root = makeProject({
          'design/swash.json': '{}',
          [file('pick-blue')]: note('pick-blue'),
          [file('pick-teal')]: note('pick-teal', 'pick-blue'),
          [file('pick-green')]: note('pick-green', 'pick-blue'),
        });
      });
      When('validate-design runs', async () => {
        result = await validate(root);
      });
      Then('it reports both notes and the note they both claim to replace', () => {
        expect(problemsOf(result)).toEqual([
          {
            file: file('pick-green'),
            field: 'supersedes',
            message:
              'names "pick-blue", which design/decisions/pick-teal.md also replaces; only one note can replace it',
          },
          {
            file: file('pick-teal'),
            field: 'supersedes',
            message:
              'names "pick-blue", which design/decisions/pick-green.md also replaces; only one note can replace it',
          },
        ]);
      });
    });

    Scenario('reads-a-chain-of-replaced-notes', ({ Given, When, Then }) => {
      let notes: z.infer<typeof DecisionNote>[] = [];
      let read: Map<string, string>;
      Given('note C supersedes note B, which supersedes note A', () => {
        // Frozen, so reading them cannot change what the files hold.
        notes = [{ id: 'c', supersedes: 'b' }, { id: 'a' }, { id: 'b', supersedes: 'a' }].map((n) =>
          Object.freeze(
            DecisionNote.parse({
              ...n,
              date: '2026-12-20',
              decision: `Choose ${n.id}.`,
              reasonType: 'preference',
              considered: [],
              files: [],
            }),
          ),
        );
      });
      When('the decision notes are read', () => {
        read = replacements(notes);
      });
      Then("A and B read as replaced and C as current, and no note's file is changed", () => {
        expect(read.get('a')).toBe('b');
        expect(read.get('b')).toBe('c');
        expect(read.has('c')).toBe(false);
        expect(notes.map((n) => n.supersedes)).toEqual(['b', undefined, 'a']);
      });
    });

    Scenario('reports-notes-that-replace-each-other-in-a-loop', ({ Given, When, Then, And }) => {
      let root = '';
      let result: Validation;
      Given('two decision notes that each supersede the other', () => {
        root = makeProject({
          'design/swash.json': '{}',
          [file('pick-blue')]: note('pick-blue', 'pick-teal'),
          [file('pick-teal')]: note('pick-teal', 'pick-blue'),
        });
      });
      When('validate-design runs', async () => {
        result = await validate(root);
      });
      Then('it reports each note with the notes in the loop', () => {
        const message =
          'is part of a loop of notes that replace each other (pick-blue, pick-teal), so no choice stands; one of them must replace none';
        expect(problemsOf(result)).toEqual([
          { file: file('pick-blue'), field: 'supersedes', message },
          { file: file('pick-teal'), field: 'supersedes', message },
        ]);
      });
      And('reading the notes marks neither as replaced', () => {
        const read = replacements([
          { id: 'pick-blue', supersedes: 'pick-teal' },
          { id: 'pick-teal', supersedes: 'pick-blue' },
        ]);
        expect([...read]).toEqual([]);
      });
    });
  },
  { excludeTags: ['integration'] },
);
