/**
 * clampToGamut + classifyGamut — keep OKLCH canonical, clamp at conversion time.
 *
 * The Ramp engine never clamps in the curve solver. Clamping happens here,
 * once per export-space conversion. If the OKLCH value fits the target gamut,
 * it passes through unchanged. Otherwise culori's chroma-reduction (binary
 * search preserving L and H) finds the in-gamut nearest neighbor.
 *
 * classifyGamut returns the tightest gamut the OKLCH fits in: sRGB, P3, or
 * out-of-P3. Used for the per-stop gamut chip and the export-panel summary.
 *
 * Spec: .claude/docs/planning/tools/ramp.md §7.
 */

import { clampChroma, converter, inGamut } from "culori";

import { gamutMapToSrgb, makeOklch, type OklchColor } from "../colorScience";
import type { ColorSpace, GamutState } from "./types";

const toRgb = converter("rgb");
const toP3 = converter("p3");

// Tolerance absorbs round-trip floating-point error so colors like pure
// red (#ff0000) — which technically belong to sRGB by definition — don't
// classify as out-of-sRGB after a hex → OKLCH → RGB round trip pushes
// one channel a few ulps past 1.0.
const GAMUT_EPSILON = 1e-3;

function fitsSrgb(oklch: OklchColor): boolean {
  const rgb = toRgb(makeOklch(oklch.l, oklch.c, oklch.h));
  if (!rgb) return false;
  const { r = 0, g = 0, b = 0 } = rgb;
  return (
    r >= -GAMUT_EPSILON &&
    r <= 1 + GAMUT_EPSILON &&
    g >= -GAMUT_EPSILON &&
    g <= 1 + GAMUT_EPSILON &&
    b >= -GAMUT_EPSILON &&
    b <= 1 + GAMUT_EPSILON
  );
}

function fitsP3(oklch: OklchColor): boolean {
  const p3 = toP3(makeOklch(oklch.l, oklch.c, oklch.h));
  if (!p3) return false;
  const { r = 0, g = 0, b = 0 } = p3;
  return (
    r >= -GAMUT_EPSILON &&
    r <= 1 + GAMUT_EPSILON &&
    g >= -GAMUT_EPSILON &&
    g <= 1 + GAMUT_EPSILON &&
    b >= -GAMUT_EPSILON &&
    b <= 1 + GAMUT_EPSILON
  );
}

// Suppress unused-import warning for inGamut (kept available for future
// callers that want strict, no-tolerance gamut checks).
void inGamut;

export interface ClampResult {
  /** OKLCH coordinates of the in-gamut value (or the input, if no clamp). */
  value: OklchColor;
  /** True iff chroma had to be reduced to fit the target gamut. */
  clamped: boolean;
  /** The unclamped input, preserved for "Clamped from oklch(...)" tooltips. */
  original: OklchColor;
}

export function classifyGamut(oklch: OklchColor): GamutState {
  if (fitsSrgb(oklch)) return "sRGB";
  if (fitsP3(oklch)) return "P3";
  return "out-of-P3";
}

export function clampToGamut(
  oklch: OklchColor,
  space: ColorSpace,
): ClampResult {
  // OKLCH is the canonical representation — no clamping for the oklch space.
  if (space === "oklch") {
    return { value: oklch, clamped: false, original: oklch };
  }

  if (space === "p3") {
    if (fitsP3(oklch)) {
      return { value: oklch, clamped: false, original: oklch };
    }
    // No P3 equivalent of colorScience's gamutMapToSrgb exists in the seam
    // (it only targets sRGB) — stays local rather than adding one silently.
    // (F3 escalation: seam is missing a P3 gamut-map function.)
    const clamped = clampChroma(
      makeOklch(oklch.l, oklch.c, oklch.h),
      "oklch",
      "p3",
    );
    return {
      value: {
        l: clamped.l ?? oklch.l,
        c: clamped.c ?? 0,
        h: clamped.h ?? oklch.h,
      },
      clamped: true,
      original: oklch,
    };
  }

  // hex / rgb / hsl all clamp to sRGB. Routed through the colorScience seam:
  // gamutMapToSrgb's own displayable() pre-check is moot here (fitsSrgb()
  // already established false, and fitsSrgb's epsilon tolerance is a
  // superset of strict displayable()), so this is byte-identical to the
  // clampChroma(oklch, "oklch") call it replaces.
  if (fitsSrgb(oklch)) {
    return { value: oklch, clamped: false, original: oklch };
  }
  return { value: gamutMapToSrgb(oklch), clamped: true, original: oklch };
}
