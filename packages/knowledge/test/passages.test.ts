// The card's failure cases and interface limits for passages and sources (knowledge-passages-with-sources).
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { knowledgeTools, loadCorpus, parseEntry, type Entry } from '../src';
import { KINDS } from '../src/corpus';

const tools = (entries: Entry[]) => {
  const [search, get] = knowledgeTools(entries);
  return {
    search: (query: string) =>
      (search!.run(search!.input.parse({ query })) as any).results as any[],
    get: (id: string) => get!.run(get!.input.parse({ id })) as any,
  };
};

// A corpus folder with one UX entry and its sources register.
function corpusWithRegister(register: string): string {
  const root = mkdtempSync(path.join(tmpdir(), 'swash-knowledge-'));
  for (const folder of Object.values(KINDS))
    mkdirSync(path.join(root, 'corpus', folder), { recursive: true });
  writeFileSync(path.join(root, 'corpus/ux/stepper.md'), '---\nname: Stepper\n---\nSteps.\n');
  mkdirSync(path.join(root, 'sources/ux'), { recursive: true });
  writeFileSync(path.join(root, 'sources/ux/stepper.yaml'), register);
  return path.join(root, 'corpus');
}

const STEPPER = parseEntry(
  'ux',
  'stepper',
  '---\nname: Stepper\n---\n## Steps\n\nNumber each step.\n\n## Validation\n\nValidate each step.\n',
);

describe('passages', () => {
  it('gives the second of two requirements with one slug the suffix -2, and reads it by that id', () => {
    const entry = parseEntry(
      'ux',
      'menu',
      [
        '---',
        'name: Menu',
        'requirements:',
        '  - id: Focus Ring',
        '    rule: Show where focus is.',
        '  - id: focus-ring',
        '    rule: Keep the ring visible on every theme.',
        '---',
        '',
      ].join('\n'),
    );
    expect(entry.passages.map((p) => p.id)).toEqual(['menu#focus-ring', 'menu#focus-ring-2']);
    expect(tools([entry]).get('menu#focus-ring-2')).toMatchObject({
      found: true,
      text: 'Keep the ring visible on every theme.',
    });
  });

  it("says a missing passage is not found, naming the entry's passage ids", () => {
    const result = tools([STEPPER]).get('stepper#nope');
    expect(result.found).toBe(false);
    expect(result.message).toContain('stepper#steps, stepper#validation');
  });

  it('cuts a passage at 800 characters in search results', () => {
    const long = parseEntry(
      'ux',
      'essay',
      `---\nname: Essay\n---\n## Length\n\n${'word '.repeat(400)}`,
    );
    const text: string = tools([long]).search('word length')[0].passage.text;
    expect(text).toHaveLength(800);
    expect(text.endsWith('...')).toBe(true);
  });
});

describe('sources register', () => {
  it.each([
    ['a source without a title or URL', 'sources:\n  - id: forms-guide\n'],
    [
      'a source whose URL is not a URL',
      'sources:\n  - id: forms-guide\n    title: A forms guide\n    url: not a url\n',
    ],
  ])('stops the corpus loading on %s', (_, register) => {
    expect(() => loadCorpus(corpusWithRegister(register))).toThrow(/not a valid sources register/);
  });
});
