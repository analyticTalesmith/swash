// A direction drawn from an aesthetic already chosen records how strongly it applies it: restrained, full, or with a secondary aesthetic.
import { describe, expect, it } from 'vitest';
import { makeProject, problemAt, validate } from './support';

const folder = (strength: string) =>
  makeProject({
    'design/swash.json': '{}',
    'design/work/calm-full/manifest.json': JSON.stringify({
      id: 'calm-full',
      stage: 'direction',
      medium: 'web',
      canvas: 'desktop',
      aesthetic: 'bauhaus',
      strength,
    }),
    'design/work/calm-full/index.html': '<p>Calm</p>',
  });

describe('the strength of a direction', () => {
  it.each(['restrained', 'full', 'with-secondary'])('accepts %s', async (strength) => {
    const result = await validate(folder(strength));
    expect(result.valid, JSON.stringify(result)).toBe(true);
  });

  it('names the field when the strength is not one of them', async () => {
    problemAt(await validate(folder('loud')), 'design/work/calm-full/manifest.json', 'strength');
  });
});
