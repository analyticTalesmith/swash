/**
 * Shared types for the Ramp tool engine module.
 * Spec: .claude/docs/planning/tools/ramp.md
 */

import type { OklchColor } from "../colorScience";

/**
 * The 11 canonical Tailwind-style stop positions used as anchor points.
 * Anchor pinning is restricted to these (not the 19-stop intermediate set).
 */
export type RampStop =
  50 | 100 | 200 | 300 | 400 | 500 | 600 | 700 | 800 | 900 | 950;

export const CANONICAL_STOPS: readonly RampStop[] = [
  50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950,
] as const;

/** The 19-stop set, including intermediate values for finer ramps. */
export type RampStop19 =
  | 50
  | 100
  | 150
  | 200
  | 250
  | 300
  | 350
  | 400
  | 450
  | 500
  | 550
  | 600
  | 650
  | 700
  | 750
  | 800
  | 850
  | 900
  | 950;

export const STOPS_19: readonly RampStop19[] = [
  50, 100, 150, 200, 250, 300, 350, 400, 450, 500, 550, 600, 650, 700, 750, 800,
  850, 900, 950,
] as const;

/** Color spaces supported in export and gamut classification. */
export type ColorSpace = "oklch" | "hex" | "rgb" | "hsl" | "p3";

/** Output format wrappers. */
export type ExportFormat =
  "tailwind-v4" | "tailwind-v3" | "css-variables" | "json";

/** Per-stop gamut classification. */
export type GamutState = "sRGB" | "P3" | "out-of-P3";

/** A curve defined by 11 Y values, one per canonical stop position. */
export type CurveNodes = readonly [
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
];

/** All three curves bundled together. */
export interface RampCurves {
  L: CurveNodes; // OKLCH L value at each stop, [0, 1]
  H: CurveNodes; // signed degree offset from input H, [-180, 180]
  /**
   * Saturation values. Interpretation depends on RampInput.saturationMode:
   *   • gamut-target — fraction of max sRGB chroma at this (L, H). 1.0 sits
   *     at the sRGB boundary; >1.0 pushes into P3 territory.
   *   • input-multiplier — multiplier on the input color's chroma.
   */
  S: CurveNodes;
}

export type AnchorMode = "auto" | RampStop;

/**
 * How the saturation curve's Y values are interpreted.
 *   • "gamut-target" (default) — Tailwind/Radix-style: chroma = maxSrgbChroma(L, H) × Y.
 *   • "input-multiplier" — chroma = inputC × Y.
 */
export type SaturationMode = "gamut-target" | "input-multiplier";

export interface RampInput {
  /** The input color in canonical OKLCH. */
  oklch: OklchColor;
  /** Anchor mode: auto (formula-derived) or an explicit stop. */
  anchorStop: AnchorMode;
  /** The three curves. */
  curve: RampCurves;
  /** Sampling resolution. */
  stopList: 11 | 19;
  /** How to interpret the S curve. Defaults to "gamut-target". */
  saturationMode?: SaturationMode;
}

/** A single resolved stop in a generated ramp. */
export interface RampStopResult {
  stop: RampStop | RampStop19;
  /** Canonical OKLCH source of truth (no clamping at this level). */
  oklch: OklchColor;
  /** Per-space rendering — clamping applied at conversion time. */
  hex: string;
  rgb: { r: number; g: number; b: number };
  hsl: { h: number; s: number; l: number };
  p3: { r: number; g: number; b: number };
  /** Gamut classification of the OKLCH value. */
  gamut: GamutState;
  /** True iff the OKLCH had to be clamped to fit sRGB (hex/rgb/hsl). */
  clampedToSrgb: boolean;
  /** True iff the OKLCH had to be clamped to fit P3. */
  clampedToP3: boolean;
}
