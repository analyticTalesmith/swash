import {
  clampChroma,
  converter,
  differenceCiede2000,
  filterDeficiencyDeuter,
  filterDeficiencyProt,
  filterDeficiencyTrit,
  formatHex,
  parse,
  wcagContrast,
  type Color,
} from 'culori';
import { z } from 'zod';
import { defineTool } from '@swash/registry';

const FILTERS = {
  protanopia: filterDeficiencyProt,
  deuteranopia: filterDeficiencyDeuter,
  tritanopia: filterDeficiencyTrit,
} as const;
type Deficiency = keyof typeof FILTERS;

/** Below this CIEDE2000 distance, two colours are hard to tell apart. */
const CONFUSABLE_DELTA_E = 10;
const deltaE = differenceCiede2000();
const toOklch = converter('oklch');

/**
 * The nearest color to `color` that `works`, found by moving its lightness a step at a time, away from
 * `against` first and then the other way, so the hue stays the designer's. Null when no lightness works. The
 * candidate is the hex a designer would paste, and `works` is judged on that hex, so the fix is what it claims.
 */
function nudgeLightness(
  color: Color,
  against: Color,
  works: (hex: string) => boolean,
): string | null {
  const from = toOklch(color);
  const away = from.l >= (toOklch(against).l ?? 0) ? 1 : -1;
  for (const direction of [away, -away])
    for (let step = 1; step <= 100; step++) {
      const l = (from.l ?? 0) + (direction * step) / 100;
      if (l < 0 || l > 1) break;
      const candidate = hex(clampChroma({ mode: 'oklch', l, c: from.c ?? 0, h: from.h }, 'oklch'));
      if (works(candidate)) return candidate;
    }
  return null;
}

const colour = z
  .string()
  .min(1)
  .max(64)
  .refine((value) => parse(value) !== undefined, 'Not a colour culori can parse.');

export const VisionInput = z.strictObject({
  colors: z.array(colour).min(2).max(24).describe('The palette to test.'),
  pairs: z
    .array(z.strictObject({ fg: colour, bg: colour }))
    .max(48)
    .default([])
    .describe('Text and background pairs to re-check for contrast under each simulation.'),
  deficiencies: z
    .array(z.enum(['protanopia', 'deuteranopia', 'tritanopia']))
    .min(1)
    .default(['protanopia', 'deuteranopia', 'tritanopia']),
  severity: z.number().min(0).max(1).default(1).describe('1 is full dichromacy.'),
  minContrast: z.number().min(1).max(21).default(4.5),
});

const hex = (c: Color) => formatHex(c) ?? '';
/** Too close for normal vision: a problem for everyone, not a color-vision problem. */
const isIndistinguishable = (a: Color, b: Color) => deltaE(a, b) < CONFUSABLE_DELTA_E;

/** The fix moves `moving` until it is far enough from `fixed` for normal vision and under every filter given. */
function separate(moving: Color, fixed: Color, filters: ((c: Color) => Color)[]) {
  const to = nudgeLightness(moving, fixed, (candidate) => {
    const c = parse(candidate)!;
    return [(x: Color) => x, ...filters].every((f) => deltaE(f(c), f(fixed)) >= CONFUSABLE_DELTA_E);
  });
  return to && { change: 'b' as const, to, deltaE: round1(deltaE(parse(to)!, fixed)) };
}

const round1 = (n: number) => Math.round(n * 10) / 10;

/** The text color nearest `text` that reaches `minContrast` on `ground` as seen through `filter`. */
function readable(text: Color, ground: Color, filter: (c: Color) => Color, minContrast: number) {
  const to = nudgeLightness(text, ground, (candidate) => {
    // Normal vision too: a fix that passes only under the simulation would ship text most readers can't read.
    const c = parse(candidate)!;
    return (
      wcagContrast(c, ground) >= minContrast &&
      wcagContrast(filter(c), filter(ground)) >= minContrast
    );
  });
  return (
    to && {
      change: 'fg' as const,
      to,
      ratio: Math.round(wcagContrast(filter(parse(to)!), filter(ground)) * 100) / 100,
    }
  );
}

export const visionTool = defineTool({
  id: 'color-vision',
  title: 'Check a palette for colour-vision deficiencies',
  kind: 'verifier',
  runs: 'anywhere',
  example: {
    colors: ['#2563eb', '#dc2626', '#16a34a', '#f59e0b'],
    pairs: [{ fg: '#ffffff', bg: '#2563eb' }],
  },
  description:
    'Simulate protanopia, deuteranopia and tritanopia on a palette. Reports colours that become hard to tell apart (CIEDE2000 below 10) and any text pair whose contrast falls below the minimum. A pair already too close for normal vision is reported as indistinguishable for everyone, not as a deficiency problem. Every problem comes with a suggested fix and the result it reaches. Use it before relying on colour alone to carry meaning.',
  input: VisionInput,
  run: (input) => {
    const parsed = input.colors.map((c) => parse(c)!);
    const everyFilter = input.deficiencies.map((name: Deficiency) => FILTERS[name](input.severity));
    const indistinguishable = [];
    for (let i = 0; i < parsed.length; i++)
      for (let j = i + 1; j < parsed.length; j++)
        if (isIndistinguishable(parsed[i]!, parsed[j]!))
          indistinguishable.push({
            a: input.colors[i]!,
            b: input.colors[j]!,
            deltaE: round1(deltaE(parsed[i]!, parsed[j]!)),
            fix: separate(parsed[j]!, parsed[i]!, everyFilter),
          });
    const results = input.deficiencies.map((name: Deficiency) => {
      const filter = FILTERS[name](input.severity);
      const simulated = parsed.map((c) => filter(c));
      const confusable = [];
      for (let i = 0; i < simulated.length; i++)
        for (let j = i + 1; j < simulated.length; j++) {
          const distance = deltaE(simulated[i]!, simulated[j]!);
          // A pair already too close for everyone is reported once, above, not as this deficiency's problem.
          if (distance < CONFUSABLE_DELTA_E && !isIndistinguishable(parsed[i]!, parsed[j]!))
            confusable.push({
              a: input.colors[i]!,
              b: input.colors[j]!,
              deltaE: round1(distance),
              normalDeltaE: round1(deltaE(parsed[i]!, parsed[j]!)),
              fix: separate(parsed[j]!, parsed[i]!, [filter]),
            });
        }
      const pairs = input.pairs.map(({ fg, bg }) => {
        const [text, ground] = [parse(fg)!, parse(bg)!];
        const ratio = wcagContrast(filter(text), filter(ground));
        const normalRatio = wcagContrast(text, ground);
        const passes = ratio >= input.minContrast;
        return {
          fg,
          bg,
          ratio: Math.round(ratio * 100) / 100,
          normalRatio: Math.round(normalRatio * 100) / 100,
          passes,
          ...(!passes && {
            fix: readable(text, ground, filter, input.minContrast),
          }),
        };
      });
      return {
        deficiency: name,
        simulated: input.colors.map((original, i) => ({ original, seenAs: hex(simulated[i]!) })),
        confusable,
        failingPairs: pairs.filter((p) => !p.passes),
        pairs,
      };
    });
    const problems = results.reduce(
      (n, r) => n + r.confusable.length + r.failingPairs.length,
      indistinguishable.length,
    );
    return { passes: problems === 0, problems, indistinguishable, results };
  },
});
