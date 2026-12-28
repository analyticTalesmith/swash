// A medium's canvases reach callers, so the design folder can check a canvas or a page width against its medium (design-module).
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { knowledgeTools, loadCorpus, parseEntry } from '../src';

const CORPUS = path.resolve(import.meta.dirname, '../corpus');

describe('canvases of a medium', () => {
  it('reads each canvas name and width from the front matter', () => {
    const entry = parseEntry(
      'medium',
      'poster',
      '---\nname: Poster\ncanvases:\n  - { name: a3, width: 1123 }\n  - { name: a4, width: 794 }\n---\nPrinted.\n',
    );
    expect(entry.canvases).toEqual([
      { name: 'a3', width: 1123 },
      { name: 'a4', width: 794 },
    ]);
  });

  it('gives every committed medium its canvases', () => {
    const media = loadCorpus(CORPUS).filter((e) => e.kind === 'medium');
    expect(media.length).toBeGreaterThan(0);
    for (const medium of media) expect(medium.canvases?.length, medium.id).toBeGreaterThan(0);
    expect(media.find((e) => e.id === 'web')?.canvases).toContainEqual({
      name: 'phone',
      width: 390,
    });
  });

  it('reads a canvas height and whether the canvas is fixed, and leaves both off a page', () => {
    const media = loadCorpus(CORPUS).filter((e) => e.kind === 'medium');
    const canvases = (id: string) => media.find((e) => e.id === id)?.canvases;
    expect(canvases('deck')).toEqual([{ name: 'slide', width: 1920, height: 1080, fixed: true }]);
    expect(canvases('app')?.[0]).toEqual({ name: 'phone', width: 390, height: 844 });
    expect(canvases('web')?.every((c) => c.height === undefined && !c.fixed)).toBe(true);
  });

  it('refuses a canvas without a whole-number width, naming the entry', () => {
    expect(() =>
      parseEntry('medium', 'poster', '---\ncanvases:\n  - { name: a3, width: wide }\n---\nx\n'),
    ).toThrow(/poster/);
  });

  it('gives an entry of another kind no canvases', () => {
    expect(
      parseEntry('ux', 'stepper', '---\nname: Stepper\n---\nSteps.\n').canvases,
    ).toBeUndefined();
  });
});

describe('knowledge-get on a medium', () => {
  const get = knowledgeTools(loadCorpus(CORPUS)).find((tool) => tool.id === 'knowledge-get')!;

  it('gives its canvases, and no other kind of entry any', async () => {
    expect(await get.run(get.input.parse({ id: 'video' }))).toMatchObject({
      canvases: [
        { name: 'wide', width: 1920, height: 1080, fixed: true },
        { name: 'square', width: 1080, height: 1080, fixed: true },
        { name: 'tall', width: 1080, height: 1920, fixed: true },
      ],
    });
    expect(await get.run(get.input.parse({ id: 'art-deco' }))).not.toHaveProperty('canvases');
  });
});
