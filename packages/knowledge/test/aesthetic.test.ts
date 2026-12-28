// An aesthetic's registers, media, lenses and colour scheme types reach callers, so the system module can draw
// directions from them (system-module).
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { loadCorpus, parseEntry } from '../src';

const CORPUS = path.resolve(import.meta.dirname, '../corpus');

describe('the fields of an aesthetic', () => {
  it('reads its registers, media, lenses and scheme types from the front matter', () => {
    const entry = parseEntry(
      'aesthetic',
      'calm-swiss',
      '---\nregisters: [calm, editorial]\nmedia: [web]\nlenses: [halftone]\ncolour:\n  schemeTypes: [monochrome]\n---\nGrid.\n',
    );
    expect(entry.aesthetic).toEqual({
      registers: ['calm', 'editorial'],
      media: ['web'],
      lenses: ['halftone'],
      schemeTypes: ['monochrome'],
    });
  });

  it('gives every committed aesthetic a register, a medium and a scheme type', () => {
    const aesthetics = loadCorpus(CORPUS).filter((e) => e.kind === 'aesthetic');
    expect(aesthetics.length).toBeGreaterThan(0);
    for (const entry of aesthetics) {
      expect(entry.aesthetic?.registers.length, entry.id).toBeGreaterThan(0);
      expect(entry.aesthetic?.media.length, entry.id).toBeGreaterThan(0);
      expect(entry.aesthetic?.schemeTypes.length, entry.id).toBeGreaterThan(0);
    }
  });

  it('refuses a field that is not a list of names, naming the entry', () => {
    expect(() =>
      parseEntry('aesthetic', 'calm-swiss', '---\nregisters: calm\nmedia: [web]\n---\nx\n'),
    ).toThrow(/calm-swiss/);
  });

  it('gives an entry of another kind no aesthetic fields', () => {
    expect(parseEntry('medium', 'web', '---\nname: Web\n---\nPages.\n').aesthetic).toBeUndefined();
  });
});
