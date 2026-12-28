import { wcagContrast } from 'culori';
import { describe, expect, it } from 'vitest';
import { visionTool } from '../src';

const run = (input: object) => visionTool.run(visionTool.input.parse(input)) as any;

describe('color-vision', () => {
  // Equal-lightness red and green: CIEDE2000 62 normally, about 1 under deuteranopia.
  it('flags a red and green pair as confusable under deuteranopia', () => {
    const out = run({ colors: ['#ff6666', '#66aa66'], deficiencies: ['deuteranopia'] });
    expect(out.passes).toBe(false);
    expect(out.results[0].confusable).toHaveLength(1);
  });

  it('passes blue and orange, the usual safe pair', () => {
    expect(run({ colors: ['#0072b2', '#e69f00'] }).passes).toBe(true);
  });

  it('re-checks text contrast under each simulation', () => {
    const out = run({ colors: ['#000000', '#ffffff'], pairs: [{ fg: '#000000', bg: '#ffffff' }] });
    for (const r of out.results) expect(r.pairs[0].passes).toBe(true);
  });

  it('gives a pair only a deficiency confuses its normal-vision baseline and a fix that works', () => {
    const out = run({ colors: ['#ff6666', '#66aa66'], deficiencies: ['deuteranopia'] });
    const [pair] = out.results[0].confusable;
    expect(pair.normalDeltaE).toBeGreaterThan(10);
    expect(out.indistinguishable).toEqual([]);
    const moved = run({ colors: ['#ff6666', pair.fix.to], deficiencies: ['deuteranopia'] });
    expect(moved.passes).toBe(true);
    expect(pair.fix.deltaE).toBeGreaterThanOrEqual(10);
  });

  it('gives a failing text pair a fix that reaches the minimum under that simulation', () => {
    const out = run({
      colors: ['#cc8888', '#ffffff'],
      pairs: [{ fg: '#cc8888', bg: '#ffffff' }],
      deficiencies: ['protanopia'],
    });
    const failing = out.results[0].failingPairs[0];
    expect(failing.normalRatio).toBeGreaterThan(0);
    expect(failing.fix.ratio).toBeGreaterThanOrEqual(4.5);
    expect(wcagContrast(failing.fix.to, '#ffffff')).toBeGreaterThanOrEqual(4.5);
    const fixed = run({
      colors: ['#000000', '#ffffff'],
      pairs: [{ fg: failing.fix.to, bg: '#ffffff' }],
      deficiencies: ['protanopia'],
    });
    expect(fixed.results[0].pairs[0].passes).toBe(true);
  });

  it('rejects something that is not a colour', () => {
    expect(visionTool.input.safeParse({ colors: ['#000', 'banana-ish'] }).success).toBe(false);
  });
});
