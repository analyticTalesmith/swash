// From ../prism src/schemas/generate.ts at e84c223, without the contrast and type-scale inputs: those are the
// engine's `contrast` and `type-scale` tools (ADR 0015).
import { distinct } from '@swash/design';
import { z } from 'zod';

const Hex = z.string().regex(/^#[0-9a-fA-F]{6}$/, 'must be a hex colour like #0e8f8f');

export const SchemeType = z.enum([
  'monochrome',
  'black-and-white',
  'analogous',
  'complementary',
  'split-complementary',
  'triadic',
  'neutral-with-accent',
  'dark-with-accent',
  'polychrome',
]);

export const ColourInput = z.strictObject({
  brand: Hex,
  scheme: SchemeType,
  theme: z.enum(['light', 'dark']).default('light'),
  seed: z.number().int().min(0).default(0),
  semantic: z
    .strictObject({
      shareWarningAndDanger: z
        .boolean()
        .default(false)
        .describe(
          'Give warning and danger one color, when the product has no need to tell them apart.',
        ),
      colors: z
        .strictObject({ success: Hex, warning: Hex, danger: Hex, info: Hex })
        .partial()
        .default({})
        .describe(
          'Semantic colors the person agreed, as fills: each is kept as given, checked against the brand and the others, and any clash is reported.',
        ),
    })
    .default({ shareWarningAndDanger: false, colors: {} }),
  neutral: z
    .strictObject({
      hue: z.number().min(0).max(360),
      chroma: z.number().min(0).max(0.05),
    })
    .optional()
    .describe(
      'The direction the neutrals lean (a warm charcoal: a warm hue at a small chroma), in place of gray or the brand tint.',
    ),
});

export const SpacingInput = z.strictObject({
  unit: z.union([z.literal(4), z.literal(8)]),
  shape: z.enum(['linear', 'geometric']),
  steps: z.number().int().min(1).max(12),
});

export const DirectionsInput = z.strictObject({
  registers: distinct(z.string().min(1)).min(1).max(3),
  medium: z.string().min(1),
  count: z.union([z.literal(2), z.literal(3)]).default(3),
  lens: z.boolean().default(false),
  exclude: distinct(z.string().min(1)).default([]),
  seed: z.number().int().min(0).default(0),
});

export const CombinationsInput = z.strictObject({
  facets: z
    .record(z.string(), distinct(z.string().min(1)).min(1, 'needs at least one level'))
    .refine((facets) => Object.keys(facets).length > 0, 'needs at least one facet'),
  count: z.number().int().min(1).max(30).default(8),
  seed: z.number().int().min(0).default(0),
});

export const GeneratorId = z.enum(['colour', 'spacing', 'directions', 'combinations']);

export const GenerateInput = z.strictObject({
  generator: GeneratorId.describe(
    'Which generator to run: colour (light and dark palettes with every role, meeting the contrast floors), spacing (a space scale), directions (a seeded draw of aesthetics from the knowledge) or combinations (a seeded deal of the facets an idea can vary, one level of each).',
  ),
  input: z
    .record(z.string(), z.unknown())
    .describe(
      "The generator's input. colour: { brand: hex, scheme, theme?, seed?, semantic?: { shareWarningAndDanger?, colors?: { success?, warning?, danger?, info? } }, neutral?: { hue, chroma } }; spacing: { unit: 4 or 8, shape: linear or geometric, steps }; directions: { registers, medium, count?, lens?, exclude?, seed? }; combinations: { facets: { name: [levels] }, count?, seed? }.",
    ),
  write: z
    .boolean()
    .default(false)
    .describe('Also save the token files as a proposal under design/work/<generator>-<seed>/.'),
});

export interface GenerateAnswer {
  generator: z.infer<typeof GeneratorId>;
  files: { path: string; tokens: Record<string, unknown> }[];
  report: {
    palette?: 'light' | 'dark';
    foreground: string;
    background: string;
    ratio: number;
    floor: number;
  }[];
  notes: string[];
  directions?: { aesthetic: string; register: string; lens?: string }[];
  combinations?: Record<string, string>[];
}
