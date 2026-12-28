import { converter, differenceEuclidean, formatHex, rgb } from 'culori';
import { describe, expect, it } from 'vitest';
import { rampTool, resolveColorTool, typeScaleTool } from '../src';

const call = (tool: typeof rampTool, input: object) => tool.run(tool.input.parse(input)) as any;

describe('ramp', () => {
  it('makes 11 stops from a hex colour, with lightness falling from 50 to 950', () => {
    const out = call(rampTool, { color: '#2563eb' });
    expect(out.stops).toHaveLength(11);
    const ls = out.stops.map((s: any) => s.oklch.l);
    for (let i = 1; i < ls.length; i++) expect(ls[i]).toBeLessThan(ls[i - 1]);
  });

  it('accepts a colour name', () => {
    expect(call(rampTool, { color: 'dusty rose' }).stops).toHaveLength(11);
  });

  it('says so when the colour cannot be read', () => {
    expect(call(rampTool, { color: 'not a colour at all qq' })).toMatchObject({ ok: false });
  });

  // Card ramps-keep-the-brand: the default (match) as a property over a grid of sRGB seeds (every hue, from
  // black to white, from grey to fully saturated) in every style, both stop counts, with the ends leaning
  // and in lightness order.
  it('puts the input colour on its anchor shade within 1 ΔE, and no shade more saturated, in every style', () => {
    const deltaE = differenceEuclidean('oklab');
    const toOklch = converter('oklch');
    const seeds: string[] = [];
    for (let r = 0; r <= 255; r += 51)
      for (let g = 0; g <= 255; g += 51)
        for (let b = 0; b <= 255; b += 51)
          seeds.push(formatHex(rgb({ mode: 'rgb', r: r / 255, g: g / 255, b: b / 255 })));
    const styles = rampTool.input.shape.style.unwrap().options;
    const misses: string[] = [];
    for (const color of seeds)
      for (const style of styles)
        for (const extra of [
          {},
          { stops: 19, ends: { light: 'warm', dark: 'cool', amount: 'clear' } },
        ]) {
          const out = call(rampTool, { color, style, ...extra });
          const anchor = out.stops.find((s: any) => s.stop === out.anchor.stop);
          const d = 100 * deltaE(anchor.hex, color);
          if (!(d < 1))
            misses.push(`${color} ${style} ${JSON.stringify(extra)}: anchor ${d.toFixed(2)} ΔE`);
          const ls = out.stops.map((s: any) => s.oklch.l);
          if (ls.some((l: number, i: number) => i > 0 && !(l < ls[i - 1])))
            misses.push(`${color} ${style} ${JSON.stringify(extra)}: lightness out of order`);
          const chroma = toOklch(color)?.c ?? 0;
          const most = Math.max(...out.stops.map((s: any) => s.oklch.c));
          if (most > chroma + 1e-6)
            misses.push(`${color} ${style} ${JSON.stringify(extra)}: chroma ${most} > ${chroma}`);
        }
    expect(misses).toEqual([]);
  });

  // Card ramps-keep-the-brand: a color exactly between two stops of the default curve (0.93 on 100, 0.87 on 200)
  // goes to the darker one, and the caller can't choose the stop.
  it('lands a color halfway between two stops on the darker one, and refuses an anchorStop', () => {
    expect(call(rampTool, { color: 'oklch(0.9 0 0)' }).anchor.stop).toBe(200);
    expect(() => rampTool.input.parse({ color: '#3048c9', anchorStop: 500 })).toThrow();
  });

  // Card ramps-keep-the-brand: an unset end doesn't lean, and each end turns the way it was asked.
  it('leans only the ends that were set, each toward its own target', () => {
    const hues = (input: object) =>
      call(rampTool, { color: '#6b7385', ...input }).stops.map((s: any) => s.oklch.h);
    const plain = hues({});
    const darkWarm = hues({ ends: { dark: 'warm', amount: 'clear' } });
    const lightCool = hues({ ends: { light: 'cool', amount: 'clear' } });
    // #6b7385 anchors on 600 in the default style (index 6) and has hue 266: warm (55) is the shorter way up through violet, cool (250) is down.
    expect(darkWarm.slice(0, 7)).toEqual(plain.slice(0, 7));
    expect(darkWarm.at(-1)).toBeGreaterThan(plain.at(-1));
    expect(lightCool.slice(6)).toEqual(plain.slice(6));
    expect(lightCool[0]).toBeLessThan(plain[0]);
  });

  // A prefix would stop Tailwind making utilities, so only the plain CSS takes one.
  it('puts a prefix on the plain CSS names', () => {
    const out = call(rampTool, {
      color: '#2563eb',
      format: { format: 'css-variables', space: 'oklch', name: 'brand', prefix: 'acme' },
    });
    expect(out.exports[0].content).toContain('--acme-ref-color-brand-500:');
  });
});

describe('resolve-color', () => {
  it('resolves hex to OKLCH', () => {
    const out = call(resolveColorTool, { input: '#ff0000' });
    expect(JSON.stringify(out)).toContain('oklch');
  });
});

describe('type-scale', () => {
  it('builds the scale from the base and ratio', () => {
    const out = call(typeScaleTool, { base: 1, ratio: 'major-third', stepsUp: 2, stepsDown: 1 });
    expect(out.steps.map((s: any) => [s.name, s.size])).toEqual([
      ['sm', 0.8],
      ['base', 1],
      ['lg', 1.25],
      ['xl', 1.563],
    ]);
  });

  it('raises steps below the floor and says so', () => {
    const out = call(typeScaleTool, { ratio: 'golden', stepsDown: 2, floor: 0.75 });
    expect(out.steps[0].size).toBe(0.75);
    expect(out.notes).toContain('xs raised to 0.75rem');
  });
});
