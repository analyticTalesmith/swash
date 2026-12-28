// A brief written before any register is chosen (what-first-brief): the brand kit shows no registers card.
import { expect, it } from 'vitest';
import { brandParts } from '../src/board/brandBoard';

it('leaves the registers out for a brief that has none', () => {
  const primary = {
    file: 'design/tokens/color.json',
    path: 'color.primary',
    type: 'color',
    value: { colorSpace: 'srgb', components: [0.14, 0.36, 0.23] },
  };
  const brief = { id: 'brief' as const, media: ['web'], audience: 'Growers.', job: 'Find seeds.' };
  expect(brandParts([primary], [], {}, brief, null)?.registers).toBe('');
});
