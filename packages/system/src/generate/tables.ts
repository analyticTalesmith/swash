// From ../prism src/data/generatorTables.ts at e84c223, without the type scale's rows (the engine's type-scale
// tool makes type scales, ADR 0015).
export const TABLES = {
  precision: 10000,
  decimals: 4,
  indent: 2,
  tolerance: 0.00001,
  margin: 0.0002,
  light: {
    ground: 0.99,
    surface: 0.97,
    raised: 0.95,
    ink: 0.18,
    muted: 0.4,
    border: 0.75,
    status: 0.55,
    fill: 0.55,
    warningFill: 0.84,
  },
  dark: {
    ground: 0.14,
    surface: 0.19,
    raised: 0.24,
    ink: 0.96,
    muted: 0.8,
    border: 0.45,
    status: 0.72,
    fill: 0.62,
    warningFill: 0.84,
  },
  /** A brand colour with less chroma than this has no hue to tint the neutrals with. */
  achromatic: 0.02,
  /** Halving the interval in the lightness search. */
  halves: 2,
  tint: 0.012,
  darken: 0.06,
  varyingSchemes: [
    'analogous',
    'split-complementary',
    'triadic',
    'polychrome',
  ] as readonly string[],
  /**
   * How much of the most chroma a screen can show, at a semantic color's lightness and hue, the color takes: near
   * the top, so danger reads as alarm and a destructive button never looks disabled (ThemeWorks' sampler.ts caps
   * its semantic colors at 92% of that most).
   */
  vividness: 0.9,
  /**
   * The semantic families, from ../themeworks src/lib/engine/palette/semanticZones.ts at 4a7aa7b: where each
   * family aims (center), the half-width of the band that still reads as its meaning (range) and how near
   * another color may come before one of them moves (collision). Warning sits toward yellow and danger toward
   * crimson, so neither reads as an orange brand. Danger's band is narrower than ThemeWorks' (3 to 33): below
   * about 14 a vivid red turns raspberry, and the owner asked for a danger that stays crimson.
   */
  semantic: {
    success: { center: 145, range: 18, collision: 18 },
    info: { center: 230, range: 22, collision: 14 },
    warning: { center: 88, range: 12, collision: 14 },
    danger: { center: 22, range: 8, collision: 16 },
  },
  /**
   * The collision distance for the brand and the accent, and how it widens with chroma, from
   * ../themeworks src/lib/engine/palette/uniqueness.ts at 4a7aa7b: two saturated hues read as one color at a
   * gap where two muted ones don't, so the distance grows by up to `boost` between `lowChroma` and `highChroma`.
   */
  collision: { brand: 18, boost: 0.8, lowChroma: 0.04, highChroma: 0.12 },
  offsets: {
    monochrome: 0,
    'black-and-white': 0,
    analogous: 30,
    complementary: 180,
    'split-complementary': 150,
    triadic: 120,
    'neutral-with-accent': 0,
    'dark-with-accent': 0,
    polychrome: 100,
  },
  variation: 20,
  circle: 360,
  geometric: [1, 2, 3, 4, 6, 8, 12, 16, 24, 32, 48, 64],
};
