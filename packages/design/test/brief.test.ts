// The brief is a file users keep (C1): briefs written before `context`, `success` and `business` must still parse, and a
// brief written before any register is chosen must still be read by the files built from it.
import { describe, expect, it } from 'vitest';
import { Brief, projectDesignMd } from '../src';

const OLD = {
  id: 'brief',
  name: 'Larder & Lane',
  registers: ['warm', 'functional'],
  media: ['web-app'],
  audience: 'The host of a 40-cover restaurant, on the host-stand tablet.',
  job: 'Seat a walk-in in seconds and never miss an allergy.',
  locked: ['The awning green.'],
  stack: 'React with Vite.',
};
const { registers: _registers, ...whatFirst } = OLD;
const CONTEXT = { meet: ['use'], device: 'A tablet on the host stand.', attention: 'Interrupted.' };

describe('Brief', () => {
  it('reads a brief written before context and success', () => {
    expect(Brief.parse(OLD)).toEqual(OLD);
  });

  it('reads a brief with no registers, context and success', () => {
    const brief = { ...whatFirst, context: CONTEXT, success: ['A walk-in is seated in two taps.'] };
    expect(Brief.parse(brief)).toEqual(brief);
  });

  it.each([
    ['a way of meeting it that is not glance, present, read or use', { meet: ['scroll'] }],
    ['no device', { device: undefined }],
    ['a field it does not know', { mood: 'calm' }],
  ])('refuses a context with %s', (_, change) => {
    expect(Brief.safeParse({ ...OLD, context: { ...CONTEXT, ...change } }).success).toBe(false);
  });

  it('refuses stakes that are not one of the three levels', () => {
    expect(Brief.safeParse({ ...OLD, stakes: 'mvp' }).success).toBe(false);
  });

  it('reads a brief with a business goal and its measure, and refuses one without the measure', () => {
    const business = {
      goal: 'More teams choose annual.',
      measure: 'Share of new plans that are annual.',
    };
    expect(Brief.parse({ ...OLD, business })).toEqual({ ...OLD, business });
    expect(Brief.safeParse({ ...OLD, business: { goal: business.goal } }).success).toBe(false);
    expect(Brief.safeParse({ ...OLD, business: { ...business, kpi: 'x' } }).success).toBe(false);
  });

  it('refuses an empty list of success outcomes', () => {
    expect(Brief.safeParse({ ...OLD, success: [] }).success).toBe(false);
  });
});

describe('DESIGN.md from a brief with no registers', () => {
  it('writes the job and leaves the registers out', () => {
    const brief = `---\nid: brief\nmedia: [web]\naudience: Growers.\njob: Find seeds.\n---\n`;
    const tokens = {
      file: 'design/tokens/color.json',
      data: { color: { $type: 'color', primary: { $value: '#245c3a' } } },
    };
    const text = [...projectDesignMd([tokens], [], { brief }).values()].join('\n');
    expect(text).toMatch(/Find seeds\. Audience and constraints/);
    expect(text).not.toMatch(/Registers/);
  });
});
