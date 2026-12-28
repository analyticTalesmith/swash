import { z } from 'zod';
import { defineTool } from '@swash/registry';

// Ported from Prism's type-scale generator (see vendor/README.md).
const RATIOS = {
  'minor-second': 1.067,
  'major-second': 1.125,
  'minor-third': 1.2,
  'major-third': 1.25,
  'perfect-fourth': 1.333,
  'augmented-fourth': 1.414,
  'perfect-fifth': 1.5,
  golden: 1.618,
} as const;
const NAMES = ['xs', 'sm', 'base', 'lg', 'xl', '2xl', '3xl', '4xl', '5xl', '6xl', '7xl'];
const LEADING = [1.6, 1.55, 1.5, 1.45, 1.4, 1.35, 1.3, 1.25, 1.2, 1.15, 1.1];
const WEIGHTS = [400, 400, 400, 500, 600, 700, 800, 900, 900, 900, 900];
const BASE_INDEX = NAMES.indexOf('base');

export const TypeScaleInput = z.strictObject({
  base: z.number().min(0.875).max(1.25).default(1).describe('Body size in rem.'),
  ratio: z
    .enum(Object.keys(RATIOS) as [keyof typeof RATIOS, ...(keyof typeof RATIOS)[]])
    .default('major-third'),
  stepsUp: z.number().int().min(1).max(8).default(5),
  stepsDown: z.number().int().min(0).max(2).default(2),
  floor: z
    .number()
    .min(0.625)
    .max(1)
    .default(0.75)
    .describe('Smallest size allowed, in rem. Smaller steps are raised to it.'),
});

const round = (n: number) => Math.round(n * 1000) / 1000;

export const typeScaleTool = defineTool({
  id: 'type-scale',
  title: 'Generate a type scale',
  kind: 'generator',
  runs: 'anywhere',
  example: { base: 1, ratio: 'major-third' },
  description:
    'Generate a modular type scale from a body size and ratio: a size, line height and weight for each step (xs to 7xl), as design tokens and CSS variables. Sizes below the floor are raised to it. Use it instead of choosing font sizes one at a time.',
  input: TypeScaleInput,
  run: (input) => {
    const steps = [];
    const notes: string[] = [];
    for (let step = -input.stepsDown; step <= input.stepsUp; step++) {
      const index = step + BASE_INDEX;
      const name = NAMES[index]!;
      const raw = input.base * RATIOS[input.ratio] ** step;
      if (raw < input.floor) notes.push(`${name} raised to ${input.floor}rem`);
      steps.push({
        name,
        size: round(Math.max(input.floor, raw)),
        leading: LEADING[index]!,
        weight: WEIGHTS[index]!,
      });
    }
    const tokens = {
      text: Object.fromEntries(
        steps.map((s) => [
          s.name,
          {
            size: { $type: 'dimension', $value: { value: s.size, unit: 'rem' } },
            leading: { $type: 'number', $value: s.leading },
            weight: { $type: 'fontWeight', $value: s.weight },
          },
        ]),
      ),
    };
    const css = steps
      .map(
        (s) => `  --text-${s.name}: ${s.size}rem;\n  --text-${s.name}--line-height: ${s.leading};`,
      )
      .join('\n');
    return { ratio: RATIOS[input.ratio], steps, tokens, css: `:root {\n${css}\n}`, notes };
  },
});
