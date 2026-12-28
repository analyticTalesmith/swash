import { describe, expect, it } from 'vitest';
import { Bm25Index, knowledgeTools, loadCorpus, parseEntry } from '../src';

const entries = loadCorpus(
  new URL('../corpus', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'),
);
const [search, get] = knowledgeTools(entries);
const find = (query: string, kind?: string) =>
  (search!.run(search!.input.parse({ query, kind, limit: 5 })) as any).results.map(
    (r: any) => r.id,
  );

describe('corpus', () => {
  it('loads every kind', () => {
    expect(new Set(entries.map((e) => e.kind))).toEqual(
      new Set(['aesthetic', 'lens', 'medium', 'register', 'sector', 'ux']),
    );
    expect(entries.length).toBeGreaterThan(200);
  });

  it('searches an aesthetic by its fit and a sector by its keywords', () => {
    const aesthetic = parseEntry(
      'aesthetic',
      'a',
      '---\nfit:\n  sectors: [finance]\n  mood: [hopeful, calm]\n  weight: light\n---\nBody',
    );
    const sector = parseEntry('sector', 's', '---\nkeywords: [bank, wallet]\n---\nBody');
    expect(aesthetic.tags).toEqual(['finance', 'hopeful', 'calm']);
    expect(sector.tags).toEqual(['bank', 'wallet']);
  });

  it('reads front matter', () => {
    const e = parseEntry(
      'ux',
      'x',
      '---\nid: y\nname: Why\nsummary: S\nappliesTo: [about page]\n---\nBody',
    );
    expect(e).toMatchObject({
      id: 'y',
      name: 'Why',
      summary: 'S',
      tags: ['about page'],
      body: 'Body',
    });
  });
});

describe('BM25', () => {
  it('ranks the document with more matching terms first', () => {
    const index = new Bm25Index([
      { fields: [{ text: 'gold ornament', weight: 1 }] },
      { fields: [{ text: 'art deco gold ornament geometric', weight: 1 }] },
      { fields: [{ text: 'brutalist concrete', weight: 1 }] },
    ]);
    expect(index.search('art deco gold').map(([i]) => i)).toEqual([1, 0]);
  });
});

describe('retrieval eval', () => {
  it('filters by kind', () => {
    const ids = find('colour', 'register');
    expect(ids.every((id: string) => entries.find((e) => e.id === id)?.kind === 'register')).toBe(
      true,
    );
  });

  it('reads an entry by id, and reports a missing one', () => {
    expect(get!.run(get!.input.parse({ id: 'art-deco' }))).toMatchObject({
      found: true,
      name: 'Art Deco',
    });
    expect(get!.run(get!.input.parse({ id: 'nope' }))).toMatchObject({ found: false });
  });
});

describe('listing and filters (knowledge-list-and-filter)', () => {
  const ask = (input: Record<string, unknown>) => search!.run(search!.input.parse(input)) as any;
  const ids = (input: Record<string, unknown>) => ask(input).results.map((r: any) => r.id);
  const front = (id: string) => entries.find((e) => e.id === id)!.aesthetic!;
  const registers = entries
    .filter((e) => e.kind === 'register')
    .map((e) => e.id)
    .sort();

  it.each([
    ['no query', { kind: 'register' }],
    ['an empty query', { kind: 'register', query: '' }],
  ])('lists a kind in id order with %s, with the total', (_, input) => {
    expect(ask(input)).toMatchObject({ total: registers.length });
    expect(ids(input)).toEqual(registers);
  });

  it('cuts a list at the limit and still gives the total', () => {
    expect(ask({ kind: 'aesthetic', limit: 2 })).toMatchObject({ total: 148 });
    expect(ids({ kind: 'aesthetic', limit: 2 })).toHaveLength(2);
    expect(ids({ kind: 'aesthetic' })).toHaveLength(50);
  });

  it.each([
    [
      { query: 'neon glow', medium: 'web-app' },
      (id: string) => front(id).media.includes('web-app'),
    ],
    [
      { query: 'neon glow', register: 'calm' },
      (id: string) => front(id).registers.includes('calm'),
    ],
    [
      { medium: 'app', register: 'bold' },
      (id: string) => front(id).media.includes('app') && front(id).registers.includes('bold'),
    ],
  ])('keeps only aesthetics that name the filter: %o', (input, holds) => {
    const found = ids({ ...input, limit: 50 });
    expect(found.length).toBeGreaterThan(0);
    expect(found.every(holds)).toBe(true);
  });

  it.each([
    [{ register: 'loud' }, 'register', 'No register "loud".'],
    [{ medium: 'radio' }, 'medium', 'No medium "radio".'],
    [{ kind: 'lens', register: 'calm' }, 'kind', 'register and medium only filter aesthetics.'],
    [{ query: 'grid', limit: 0 }, 'limit', ''],
    [{ query: 'grid', limit: 51 }, 'limit', ''],
    [{ query: 'a' }, 'query', 'at least 2 characters'],
  ])('refuses %o, naming the field', (input, field, message) => {
    const issue = search!.input.safeParse(input).error!.issues[0]!;
    expect(issue.path).toEqual([field]);
    expect(issue.message).toContain(message);
  });

  it.each([['Signature'], ['signature']])('reads one section by its heading, %s', (section) => {
    expect(get!.run(get!.input.parse({ id: 'bauhaus', section }))).toMatchObject({
      found: true,
      id: 'bauhaus#signature',
      entry: 'bauhaus',
      heading: 'Signature',
    });
  });

  it('names the sections there are when one is missing, and refuses a section with a passage id', () => {
    expect(get!.run(get!.input.parse({ id: 'bauhaus', section: 'Shape' }))).toEqual({
      found: false,
      message: expect.stringMatching(/^No section "Shape" in bauhaus\. Its sections: .*Signature/),
    });
    expect(
      get!.input.safeParse({ id: 'bauhaus#spirit', section: 'Spirit' }).error!.issues[0]!.path,
    ).toEqual(['section']);
  });
});
