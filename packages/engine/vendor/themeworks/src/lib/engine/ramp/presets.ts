/**
 * Curve preset library + Style compositions for the Ramp tool.
 *
 * Per-curve presets are immutable 11-Y-value snapshots, one per stop. The
 * snapshot model: picking a preset fills the curve's 11 values, then
 * disengages — the curve IS the values from that point on.
 *
 * Style compositions bundle one preset from each axis (L, H, S) into a
 * single named choice. The Style label reflects current state if all three
 * curves match a known composition; otherwise reads "Custom."
 *
 * Spec: .claude/docs/planning/tools/ramp.md §5.1 + §5.2.
 */

import type { CurveNodes, RampCurves } from "./types";

// ── L curve presets ──────────────────────────────────────────────
//
// Each preset is 11 absolute OKLCH L values, one per canonical stop.
// The default ("Tailwind") matches the L progression of Tailwind's
// reference palettes: 500 sits at L≈0.62 (not 0.50), so the mid stops
// actually look like saturated brand colors instead of muted greys.
// "Linear" is kept as the strict equidistant option.

export type LPresetName =
  | "Tailwind"
  | "Linear"
  | "Compressed"
  | "Mid-emphasis"
  | "Light-bias"
  | "Dark-bias";

export const L_PRESETS: Record<LPresetName, CurveNodes> = {
  // Bowed toward bright mids — derived from sampling Tailwind blue/red/etc.
  // Endpoints tuned: 50 sits at 0.96 (not 0.97) so it doesn't crowd pure
  // white; 950 sits at 0.24 (not 0.20) so the dark end has enough L-room
  // for noticeable chroma — at L=0.20 the gamut envelope collapses to
  // near-black; at L=0.24 we get a recognizably saturated very-dark color.
  Tailwind: [0.96, 0.93, 0.87, 0.79, 0.71, 0.62, 0.52, 0.43, 0.36, 0.28, 0.24],
  // Strict equidistant: L = 1 - stop/1000.
  Linear: [0.95, 0.9, 0.8, 0.7, 0.6, 0.5, 0.4, 0.3, 0.2, 0.1, 0.05],
  Compressed: [0.92, 0.88, 0.79, 0.7, 0.6, 0.5, 0.4, 0.3, 0.21, 0.12, 0.1],
  "Mid-emphasis": [
    0.95, 0.92, 0.85, 0.72, 0.58, 0.5, 0.42, 0.28, 0.15, 0.08, 0.05,
  ],
  "Light-bias": [
    0.97, 0.93, 0.85, 0.74, 0.6, 0.46, 0.34, 0.24, 0.16, 0.1, 0.05,
  ],
  "Dark-bias": [0.95, 0.9, 0.84, 0.76, 0.66, 0.54, 0.4, 0.26, 0.15, 0.07, 0.03],
};

// ── H curve presets (signed degree offset per stop) ──────────────

export type HPresetName = "Flat" | "Subtle" | "Lush" | "Photographic";

export const H_PRESETS: Record<HPresetName, CurveNodes> = {
  Flat: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  // Subtle reduced from ±12° to ±3° — Tailwind/Radix ramps barely shift
  // hue at all; the chroma + lightness curves do most of the work. Larger
  // shifts produce visibly off-brand drift across the ramp.
  Subtle: [3, 2, 1, 0, 0, 0, 0, 0, -1, -2, -3],
  Lush: [12, 9, 6, 3, 0, 0, -3, -6, -9, -12, -15],
  Photographic: [5, 3, 1, 0, 0, 0, 0, 0, -1, -3, -5],
};

// ── S curve presets (gamut-target by default) ────────────────────
//
// Y is interpreted as fraction of max sRGB chroma at this stop's L+H
// (per RampInput.saturationMode). Y=1.0 sits exactly at the sRGB boundary;
// Y<1 backs off; Y>1 pushes into P3 territory.

export type SPresetName = "Flat" | "Subtle" | "Faded" | "Lush" | "Photographic";

export const S_PRESETS: Record<SPresetName, CurveNodes> = {
  // Always-max sRGB chroma at every stop. Matches how Tailwind/Radix
  // build their reference ramps — chroma stays at the gamut envelope
  // across the whole ramp; the L curve does the lightness work.
  Flat: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
  // Default: same as Flat. The previous "tapered ends" Subtle washed
  // the lights and darks toward grey, breaking the perceived hue family
  // (200/300 looked greyish, 950 looked black). Vivid all-the-way is
  // the right Tailwind-shape default.
  Subtle: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
  // Tapered ends — the old Subtle. Use when you explicitly want washed
  // pastels at the light end and muted darks at the bottom.
  Faded: [0.6, 0.8, 0.9, 0.95, 1.0, 1.0, 1.0, 0.95, 0.85, 0.7, 0.5],
  // Push past sRGB at the mids (P3 territory) for high-end displays.
  Lush: [0.85, 0.95, 1.0, 1.05, 1.1, 1.1, 1.1, 1.05, 1.0, 0.95, 0.85],
  // Gentle taper, more Pantone-like.
  Photographic: [0.35, 0.6, 0.85, 0.95, 1.0, 1.0, 1.0, 0.95, 0.8, 0.55, 0.3],
};

// ── Style compositions ────────────────────────────────────────────

export type StyleName =
  | "Brand-default"
  | "Editorial"
  | "Photographic"
  | "Vintage"
  | "High-contrast"
  | "Brand-pop";

interface StyleSpec {
  L: LPresetName;
  H: HPresetName;
  S: SPresetName;
}

export const STYLE_SPECS: Record<StyleName, StyleSpec> = {
  // Default cold-start: Tailwind/Radix-shape with no hue shift, max sRGB
  // chroma at every stop. The vivid baseline that most teams want.
  "Brand-default": { L: "Tailwind", H: "Flat", S: "Flat" },
  Editorial: { L: "Compressed", H: "Subtle", S: "Lush" },
  Photographic: { L: "Mid-emphasis", H: "Photographic", S: "Photographic" },
  Vintage: { L: "Compressed", H: "Lush", S: "Photographic" },
  // High-contrast leans on the strict Linear L distribution for max range.
  "High-contrast": { L: "Linear", H: "Flat", S: "Flat" },
  "Brand-pop": { L: "Mid-emphasis", H: "Subtle", S: "Lush" },
};

/** Resolve a Style name to its bundled curves (deep-cloned to keep mutations local). */
export function styleToCurves(name: StyleName): RampCurves {
  const spec = STYLE_SPECS[name];
  return {
    L: [...L_PRESETS[spec.L]] as unknown as CurveNodes,
    H: [...H_PRESETS[spec.H]] as unknown as CurveNodes,
    S: [...S_PRESETS[spec.S]] as unknown as CurveNodes,
  };
}

/** The default cold-start composition. */
export const DEFAULT_STYLE: StyleName = "Brand-default";

// ── Snapshot equality ─────────────────────────────────────────────

const EPSILON = 1e-9;

function nodesEqual(a: CurveNodes, b: CurveNodes): boolean {
  for (let i = 0; i < 11; i++) {
    if (Math.abs(a[i] - b[i]) > EPSILON) return false;
  }
  return true;
}

/** Find the L preset name matching the given curve, or "Custom" if none. */
export function detectLPreset(nodes: CurveNodes): LPresetName | "Custom" {
  for (const name of Object.keys(L_PRESETS) as LPresetName[]) {
    if (nodesEqual(nodes, L_PRESETS[name])) return name;
  }
  return "Custom";
}

export function detectHPreset(nodes: CurveNodes): HPresetName | "Custom" {
  for (const name of Object.keys(H_PRESETS) as HPresetName[]) {
    if (nodesEqual(nodes, H_PRESETS[name])) return name;
  }
  return "Custom";
}

export function detectSPreset(nodes: CurveNodes): SPresetName | "Custom" {
  for (const name of Object.keys(S_PRESETS) as SPresetName[]) {
    if (nodesEqual(nodes, S_PRESETS[name])) return name;
  }
  return "Custom";
}

/**
 * Find the Style whose bundled curves exactly match the input.
 * Iterates Style snapshots directly rather than going through per-curve
 * preset detection — necessary because two presets in the same library
 * can hold identical values (e.g. S Flat and S Subtle are both all 1.0)
 * and the per-curve detector can only return one name, which may not be
 * the one the active Style expects.
 */
export function detectStyle(curves: RampCurves): StyleName | "Custom" {
  for (const styleName of Object.keys(STYLE_SPECS) as StyleName[]) {
    const styleCurves = styleToCurves(styleName);
    if (
      nodesEqual(curves.L, styleCurves.L) &&
      nodesEqual(curves.H, styleCurves.H) &&
      nodesEqual(curves.S, styleCurves.S)
    ) {
      return styleName;
    }
  }
  return "Custom";
}
