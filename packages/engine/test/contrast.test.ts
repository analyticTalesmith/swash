import { wcagContrast } from 'culori';
import { describe, expect, it } from 'vitest';
import { contrastTool } from '../src';

const run = (input: object) => contrastTool.run(contrastTool.input.parse(input)) as any;

describe('contrast', () => {
  it('refuses to fix the background of translucent text, whose ratio would be untrue', () => {
    expect(run({ fg: 'rgba(0,0,0,0.3)', bg: '#ffffff', fix: 'bg' }).ok).toBe(false);
  });

  it('black on white is 21:1 and passes every WCAG level', () => {
    const out = run({ v: 1, fg: '#000000', bg: '#ffffff' });
    expect(out.wcag.ratio).toBeCloseTo(21, 5);
    expect(out.wcag.passes).toEqual({ '3': true, '4.5': true, '7': true });
  });

  it('light grey on white fails AA', () => {
    expect(run({ v: 1, fg: '#aaaaaa', bg: '#ffffff' }).wcag.passes['4.5']).toBe(false);
  });

  // Regression for vendor patch 0002: non-hex inputs used to measure 1:1.
  it.each([
    ['black', 'white'],
    ['oklch(0 0 0)', 'oklch(1 0 0)'],
    ['rgb(0 0 0)', 'hsl(0 0% 100%)'],
  ])('%s on %s is 21:1', (fg, bg) => {
    expect(run({ fg, bg }).wcag.ratio).toBeCloseTo(21, 5);
  });

  it('rejects something that is not a colour', () => {
    expect(contrastTool.input.safeParse({ fg: 'blurple-ish', bg: '#fff' }).success).toBe(false);
  });

  // Regression for vendor patch 0001: hex inputs used to "fix" to white at 1:1.
  it.each([
    ['#7aa7ff', '#ffffff'],
    ['rgb(240, 120, 120)', '#ffffff'],
    ['#333333', '#000000'],
  ])('fixing %s on %s reaches 4.5:1', (fg, bg) => {
    const out = run({ v: 1, fg, bg, fix: 'fg' });
    expect(out.fix.reached).toBe(true);
    expect(wcagContrast(out.fix.fixedValue, bg)).toBeGreaterThanOrEqual(4.5);
  });

  // Property test for patches 0002 and 0003: across a grid of colour pairs, whenever the target is
  // reachable, the fixed hex colour really passes.
  it('every reachable WCAG fix passes after hex rounding', () => {
    const levels = ['00', '33', '66', '99', 'cc', 'ff'];
    const colours = levels.flatMap((r) =>
      ['00', '99', 'ff'].flatMap((g) => ['33', 'cc'].map((b) => `#${r}${g}${b}`)),
    );
    let checked = 0;
    for (const fg of colours)
      for (const bg of ['#ffffff', '#000000', '#f5f0e6', '#1e293b']) {
        const out = run({ fg, bg, fix: 'fg' });
        if (out.wcag.passes['4.5'] || !out.feasibility.reachable) continue;
        checked++;
        expect(wcagContrast(out.fix.fixedValue, bg), `${fg} on ${bg}`).toBeGreaterThanOrEqual(4.5);
        expect(out.fix.reached, `${fg} on ${bg}`).toBe(true);
      }
    expect(checked).toBeGreaterThan(20);
  });
});
