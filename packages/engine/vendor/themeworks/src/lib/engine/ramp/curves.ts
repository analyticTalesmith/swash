/**
 * The three ramp curve evaluators (Lightness, Hue, Saturation).
 * All share the same monotone-cubic core; differences are in the
 * per-curve transform applied to each Y value.
 *
 *   - L: Y is the absolute OKLCH L value at this stop. No transform.
 *   - H: Y is signed degree offset; output = (inputH + offset) mod 360.
 *   - S: Y is interpreted by SaturationMode:
 *        • "gamut-target" (default) — Y is fraction of max sRGB-safe
 *          chroma at this stop's L and H. Y=1.0 sits exactly at the
 *          sRGB boundary; Y<1 backs off; Y>1 pushes into P3 territory.
 *          This is how Tailwind/Radix compute reference ramps.
 *        • "input-multiplier" — Y is a multiplier on the input color's
 *          chroma. Y=1 preserves input C; Y=2 doubles it.
 *
 * For the canonical 11-stop list, evaluator returns the 11 node Y values
 * (post-transform) verbatim — no curve fitting at output time. For the
 * 19-stop list, the 8 intermediate stops (150, 250, …, 850) are filled
 * via monotone cubic interpolation.
 *
 * Spec: .claude/docs/planning/tools/ramp.md §5.
 */

import { maxSrgbChroma } from "./maxSrgbChroma";
import { makeMonotoneInterpolator } from "./monotoneCubic";
import { CANONICAL_STOPS, type CurveNodes } from "./types";

export type SaturationMode = "gamut-target" | "input-multiplier";

/** Sample a curve's Y values at the requested stops. */
function sampleCurve(nodes: CurveNodes, stops: readonly number[]): number[] {
  const interp = makeMonotoneInterpolator(CANONICAL_STOPS, nodes);
  return stops.map((s) => {
    // Canonical-stop hits return the node verbatim (avoid FP drift through interp).
    const idx = CANONICAL_STOPS.indexOf(s as (typeof CANONICAL_STOPS)[number]);
    if (idx >= 0) return nodes[idx];
    return interp(s);
  });
}

export function evaluateLightnessCurve(
  nodes: CurveNodes,
  stops: readonly number[],
): number[] {
  return sampleCurve(nodes, stops);
}

export function evaluateHueCurve(
  nodes: CurveNodes,
  inputH: number,
  stops: readonly number[],
): number[] {
  return sampleCurve(nodes, stops).map((offset) => {
    const h = inputH + offset;
    return ((h % 360) + 360) % 360;
  });
}

/**
 * Evaluate the saturation curve at the requested stops.
 *
 * @param nodes      The 11 Y values authored by the user.
 * @param inputC     The input color's chroma. Only used when mode === "input-multiplier".
 * @param stops      The output stop set (11 or 19 stops).
 * @param ls         Per-output-stop L values (already evaluated). Used by gamut-target.
 * @param hs         Per-output-stop H values (already evaluated). Used by gamut-target.
 * @param mode       "gamut-target" (default) or "input-multiplier".
 */
export function evaluateSaturationCurve(
  nodes: CurveNodes,
  inputC: number,
  stops: readonly number[],
  ls?: readonly number[],
  hs?: readonly number[],
  mode: SaturationMode = "gamut-target",
): number[] {
  const sampled = sampleCurve(nodes, stops);
  if (mode === "input-multiplier") {
    return sampled.map((mult) => Math.max(0, inputC * mult));
  }
  // gamut-target: chroma = maxSrgbChroma(Lstop, Hstop) * Y. Falls back to
  // input-multiplier behavior if L/H per-stop arrays weren't supplied
  // (e.g. legacy test-only callers).
  if (!ls || !hs) {
    return sampled.map((mult) => Math.max(0, inputC * mult));
  }
  return sampled.map((mult, i) => {
    const maxC = maxSrgbChroma(ls[i] ?? 0, hs[i] ?? 0);
    return Math.max(0, maxC * mult);
  });
}
