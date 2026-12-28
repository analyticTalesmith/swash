import { describe, expect, it } from 'vitest';
import { readBrandNotes } from '../src';

const file = (front: string) => `---\nid: guidelines\n${front}\n---\n\nProse.\n`;

describe('the brand notes format (design/brand/guidelines.md)', () => {
  it('reads each part', () => {
    const read = readBrandNotes(
      file('voice:\n  lines:\n    - { say: Hi, not: Hello, why: Short }\nmediums:\n  web: Plain'),
    );
    expect(read).toMatchObject({
      notes: { voice: { lines: [{ say: 'Hi' }] }, mediums: { web: 'Plain' } },
    });
  });
  it('names the file and the field of each problem', () => {
    const read = readBrandNotes(file('logo:\n  clearSpace: 3\n  surprise: 1'));
    expect(read).toEqual({
      problems: expect.arrayContaining([
        expect.objectContaining({ file: 'design/brand/guidelines.md', field: 'logo.clearSpace' }),
        expect.objectContaining({ field: 'logo.surprise', message: 'is not a known field' }),
      ]),
    });
  });
  it('reads the font files the kit ships', () => {
    const read = readBrandNotes(
      file('fonts:\n  - { family: Alfa, file: fonts/alfa.woff2, weight: 100 900 }'),
    );
    expect(read).toMatchObject({
      notes: { fonts: [{ family: 'Alfa', file: 'fonts/alfa.woff2' }] },
    });
    expect(readBrandNotes(file('fonts:\n  - { family: Alfa }'))).toMatchObject({
      problems: [{ field: 'fonts.0.file', message: 'is required' }],
    });
  });
  it('reads the pictures the brand names, with or without a file, and the logo grounds', () => {
    const read = readBrandNotes(
      file(
        'pictures:\n  - { name: Tomato, file: crops/tomato.svg, kind: drawing }\n  - { name: Squash }\nlogo:\n  allowedOn: [structure]\n  notOn: [primary]',
      ),
    );
    expect(read).toMatchObject({
      notes: {
        pictures: [
          { name: 'Tomato', file: 'crops/tomato.svg', kind: 'drawing' },
          { name: 'Squash' },
        ],
        logo: { allowedOn: ['structure'], notOn: ['primary'] },
      },
    });
    expect(readBrandNotes(file('pictures:\n  - { name: Tomato, kind: sketch }'))).toMatchObject({
      problems: [{ field: 'pictures.0.kind' }],
    });
  });
  it('wants front matter', () => {
    expect(readBrandNotes('# Brand notes')).toMatchObject({
      problems: [{ file: 'design/brand/guidelines.md', field: '(file)' }],
    });
  });
});
