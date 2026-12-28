// A decision note may name the note it replaces: the old
// note stays, so anyone reading the project's records can tell which choice stands.
import { describe, expect, it } from 'vitest';
import { makeProject, problemAt, validate } from './support';

const note = (id: string, extra = '') =>
  [
    '---',
    `id: ${id}`,
    'date: 2026-12-20',
    'decision: The primary colour is teal.',
    'reasonType: preference',
    'considered: []',
    'files: []',
    ...(extra ? [extra] : []),
    '---',
    '',
    'Teal reads as calm.',
    '',
  ].join('\n');

const folder = (supersedes: string) =>
  makeProject({
    'design/swash.json': '{}',
    'design/decisions/pick-blue.md': note('pick-blue'),
    'design/decisions/pick-teal.md': note('pick-teal', `supersedes: ${supersedes}`),
  });

describe('a decision note that supersedes another', () => {
  it('is valid when it names the note it replaces by id', async () => {
    const result = await validate(folder('pick-blue'));
    expect(result.valid, JSON.stringify(result)).toBe(true);
  });

  it('reports a note that names itself as the note it replaces', async () => {
    const message = problemAt(
      await validate(folder('pick-teal')),
      'design/decisions/pick-teal.md',
      'supersedes',
    );
    expect(message).toBe('names "pick-teal", the note itself; name the earlier note it replaces');
  });

  it('names the field when the note it replaces is not given by id', async () => {
    problemAt(await validate(folder('Pick Blue')), 'design/decisions/pick-teal.md', 'supersedes');
  });
});
