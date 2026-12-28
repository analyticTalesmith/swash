/**
 * OKLCH color science via culori.
 * Wraps culori functions for gamut mapping, contrast validation,
 * and CSS formatting. All color work in ThemeWorks uses OKLCH
 * as the canonical color space (ART-02, UDS spec).
 *
 * Key invariant: every color output is sRGB-displayable. Colors
 * generated in OKLCH are gamut-mapped via chroma reduction before use.
 */

import {
  converter,
  type Oklch,
  displayable,
  clampChroma,
  wcagContrast,
  oklch as oklchMode,
  formatHex,
} from "culori";

// Ensure OKLCH mode is registered
void oklchMode;

const toOklch = converter("oklch");

/** OKLCH color as a plain object. */
export interface OklchColor {
  l: number; // 0–1 (perceptual lightness)
  c: number; // 0–0.4 (chroma)
  h: number; // 0–360 (hue angle)
}

/**
 * Convert a hex string to an OklchColor. Moved here from
 * colorNameResolver so importers don't pull the 400KB color-name-list
 * package for a simple culori wrap.
 */
export function hexToOklch(hex: string): OklchColor {
  const result = toOklch(hex) as Oklch | undefined;
  if (!result) throw new Error(`Invalid hex color: ${hex}`);
  return {
    l: result.l ?? 0,
    c: result.c ?? 0,
    h: result.h ?? 0,
  };
}

/** Result of contrast validation on a ramp. */
export interface ContrastReport {
  /** Darkest vs lightest: should be >= 7.0 for AAA. */
  fullRange: number;
  /** Stop 3 vs stop 10 (text on light bg): should be >= 4.5 for AA. */
  textOnLight: number;
  /** Whether all key pairs meet WCAG AA. */
  passesAA: boolean;
}

/**
 * Create a culori OKLCH color object.
 * Clamps L to [0,1] and normalizes H to [0,360).
 */
export function makeOklch(l: number, c: number, h: number) {
  return {
    mode: "oklch" as const,
    l: Math.max(0, Math.min(1, l)),
    c: Math.max(0, c),
    h: ((h % 360) + 360) % 360,
  };
}

/**
 * Gamut-map an OKLCH color to sRGB by reducing chroma.
 * Uses culori's binary-search clampChroma — finds the maximum
 * chroma that fits sRGB while preserving lightness and hue.
 */
export function gamutMapToSrgb(color: OklchColor): OklchColor {
  const culoriColor = makeOklch(color.l, color.c, color.h);

  if (displayable(culoriColor)) {
    return { l: culoriColor.l, c: culoriColor.c, h: culoriColor.h };
  }

  const clamped = clampChroma(culoriColor, "oklch");
  return {
    l: clamped.l ?? color.l,
    c: clamped.c ?? 0,
    h: clamped.h ?? color.h,
  };
}

/**
 * Check if an OKLCH color is displayable in sRGB.
 */
export function isDisplayable(color: OklchColor): boolean {
  return displayable(makeOklch(color.l, color.c, color.h));
}

/**
 * Format an OKLCH color as a CSS string.
 * Example: "oklch(0.545 0.12 250)"
 */
export function formatOklchCss(color: OklchColor): string {
  return `oklch(${color.l.toFixed(4)} ${color.c.toFixed(4)} ${color.h.toFixed(1)})`;
}

/**
 * Convert an OKLCH color to an sRGB hex string. Gamut-maps via chroma
 * reduction first so out-of-gamut colors emit a displayable approximation
 * rather than `undefined`. Used by tools that consume palette slots via
 * hex-based APIs (contrast utilities, inline `color:` CSS).
 */
export function oklchToHex(color: OklchColor): string {
  const mapped = isDisplayable(color) ? color : gamutMapToSrgb(color);
  const hex = formatHex(makeOklch(mapped.l, mapped.c, mapped.h));
  return hex ?? "#000000";
}

/**
 * Compute WCAG 2.0 contrast ratio between two OKLCH colors.
 * Returns a value >= 1.0 (higher = more contrast).
 *
 * Culori-based (struct input), unlike `wcagRatioFromLuminances` above
 * (hand-rolled hex path — 0.03928 threshold vs culori's 0.04045, not
 * ULP-identical). Also left separate from fix.ts's `safeContrastRatio`
 * (culori-based too, but string input + parse-failure fallback) — merging
 * would need a signature-normalizing wrapper for two call shapes that are
 * each already a thin, single-purpose adapter over culori's own
 * `wcagContrast`, not a reimplementation worth de-duplicating further.
 */
export function contrastRatio(a: OklchColor, b: OklchColor): number {
  return wcagContrast(makeOklch(a.l, a.c, a.h), makeOklch(b.l, b.c, b.h));
}

/**
 * Validate contrast ratios across a generated ramp.
 * Returns a report with key contrast measurements.
 */
export function validateRampContrast(ramp: OklchColor[]): ContrastReport {
  if (ramp.length < 2) {
    return { fullRange: 1, textOnLight: 1, passesAA: false };
  }

  const darkest = ramp[0];
  const lightest = ramp[ramp.length - 1];
  const fullRange = contrastRatio(darkest, lightest);

  // Text on light background: ~30% stop on lightest
  const textIdx = Math.min(Math.floor(ramp.length * 0.3), ramp.length - 1);
  const textOnLight = contrastRatio(ramp[textIdx], lightest);

  return {
    fullRange,
    textOnLight,
    passesAA: fullRange >= 4.5 && textOnLight >= 3.0,
  };
}

// ── WCAG 2 relative luminance + contrast ratio (hand-rolled sRGB path) ──
// Canonical home for the hex-based WCAG 2 formula shared by
// `contrast/index.ts` and `typography/contrast.ts` (both parse their own
// hex — behavior differs on malformed input — then hand off already-valid
// 0..1 channel fractions here). NOT the same as culori's `wcagContrast`
// (used by fix.ts / contrastAudit.ts / contrastRatio below): culori
// linearizes with the 0.04045 sRGB threshold, this uses the WCAG-spec
// 0.03928 threshold — the two are NOT numerically interchangeable, so they
// intentionally stay separate implementations.

/** Linearize one sRGB channel per WCAG 2 piecewise formula. Input/output 0..1. */
function srgbToLinearWcag(c: number): number {
  return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

/** WCAG 2 relative luminance from sRGB channel fractions (each 0..1). */
export function relativeLuminanceFromRgb(
  r: number,
  g: number,
  b: number,
): number {
  return (
    0.2126 * srgbToLinearWcag(r) +
    0.7152 * srgbToLinearWcag(g) +
    0.0722 * srgbToLinearWcag(b)
  );
}

/** WCAG 2 contrast ratio from two relative luminances. Symmetric, [1, 21]. */
export function wcagRatioFromLuminances(l1: number, l2: number): number {
  const hi = Math.max(l1, l2);
  const lo = Math.min(l1, l2);
  return (hi + 0.05) / (lo + 0.05);
}

/**
 * Linear interpolation.
 */
export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/**
 * OKLAB Cartesian projection: { L, a, b } where
 *   L = l (lightness, unchanged)
 *   a = c · cos(h · π/180)
 *   b = c · sin(h · π/180)
 *
 * The CSS Color Module 4 reference space for `color-interpolation: oklab`.
 * Used by mesh-gradient raster compile to enable cheap component-wise
 * linear interpolation between cells without `signedHueArc` per pixel.
 *
 * Near-zero chroma snap: when `c < 0.005` the hue is perceptually meaningless;
 * returning `(a, b) = (0, 0)` exactly kills floating-point accumulation noise
 * that otherwise appears as a faint color cast in all-gray blends.
 */
export function oklchToOklabCartesian(color: OklchColor): {
  L: number;
  a: number;
  b: number;
} {
  if (color.c < 0.005) {
    return { L: color.l, a: 0, b: 0 };
  }
  const rad = (color.h * Math.PI) / 180;
  return {
    L: color.l,
    a: color.c * Math.cos(rad),
    b: color.c * Math.sin(rad),
  };
}

// ── Hue shifting (UDS §4.2: warm lights, cool darks) ───────────────

/** Default hue anchors per UDS spec. */
const WARM_ANCHOR = 85; // yellow — lighter steps rotate toward this
const COOL_ANCHOR = 290; // purple/violet — darker steps rotate toward this

/**
 * Compute the signed shortest-arc distance from hue A to hue B.
 * Positive = clockwise, negative = counter-clockwise.
 * Range: (-180, 180]
 */
export function signedHueArc(from: number, to: number): number {
  const d = ((((to - from) % 360) + 540) % 360) - 180;
  return d;
}

/**
 * Compute hue shift for a given ramp position.
 *
 * UDS rule: lights shift toward warm anchor (~85° yellow),
 * darks shift toward cool anchor (~290° purple). Midpoint = no shift.
 *
 * @param nominalHue  The ramp's base hue
 * @param t           Position in ramp: 0 = dark end, 1 = light end
 * @param shiftRange  Total degrees of shift across the full ramp (default 20)
 * @returns           The shifted hue angle
 */
export interface HueShiftOptions {
  /** Total degrees of shift across the full ramp. Default 20. */
  range?: number;
  /** Hue target at the light end of the ramp. Default WARM_ANCHOR (~85°). */
  warmAnchorHue?: number;
  /** Hue target at the dark end of the ramp. Default COOL_ANCHOR (~290°). */
  coolAnchorHue?: number;
  /** Where along the ramp the nominal hue lands (no shift). Default 0.5. */
  midpoint?: number;
}

export function hueShift(
  nominalHue: number,
  t: number,
  shiftRangeOrOptions: number | HueShiftOptions = 20,
): number {
  const opts: HueShiftOptions =
    typeof shiftRangeOrOptions === "number"
      ? { range: shiftRangeOrOptions }
      : shiftRangeOrOptions;
  const shiftRange = opts.range ?? 20;
  const warmAnchor = opts.warmAnchorHue ?? WARM_ANCHOR;
  const coolAnchor = opts.coolAnchorHue ?? COOL_ANCHOR;
  const midpoint = opts.midpoint ?? 0.5;
  const halfShift = shiftRange / 2;

  // Distance from user-controlled midpoint: negative toward dark end,
  // positive toward light end.
  const shiftFactor = t - midpoint;
  if (shiftFactor === 0) {
    return ((nominalHue % 360) + 360) % 360;
  }

  // Choose anchor based on which end we're on.
  const anchor = shiftFactor >= 0 ? warmAnchor : coolAnchor;

  // Shortest arc toward the anchor.
  const arcToAnchor = signedHueArc(nominalHue, anchor);

  // Normalize the factor to [0, 1] across the part of the ramp we're on.
  // At the extreme of the ramp, magnitude = halfShift (same as pre-V2).
  const denom = shiftFactor >= 0 ? 1 - midpoint : midpoint;
  const normFactor = denom > 0 ? Math.abs(shiftFactor) / denom : 0;
  const magnitude = normFactor * halfShift;

  // Don't overshoot the anchor.
  const cappedMagnitude = Math.min(magnitude, Math.abs(arcToAnchor));
  const offset = cappedMagnitude * Math.sign(arcToAnchor);

  return (((nominalHue + offset) % 360) + 360) % 360;
}

// ── Chroma tapering (UDS §4.2: peak mid-ramp, taper at extremes) ───

export interface ChromaTaperOptions {
  /** Minimum multiplier at extremes. Default 0.35. */
  floor?: number;
  /** Where along the ramp peak chroma lands. Default 0.5. */
  peakPosition?: number;
  /** Steepness of the bell. >1 = steeper, <1 = flatter. Default 1.0. */
  tension?: number;
}

/**
 * Compute chroma multiplier for a ramp position.
 * Bell-shaped curve peaking at `peakPosition`, tapering to `floor` at
 * extremes.
 *
 * Accepts either the legacy `(t, floor)` signature or an options object
 * for finer curve control (peakPosition + tension) consumed by the
 * V2 theme-builder color curve editor.
 */
export function chromaTaper(
  t: number,
  floorOrOptions: number | ChromaTaperOptions = 0.35,
): number {
  const opts: ChromaTaperOptions =
    typeof floorOrOptions === "number"
      ? { floor: floorOrOptions }
      : floorOrOptions;
  const floor = opts.floor ?? 0.35;
  const peak = opts.peakPosition ?? 0.5;
  const tension = opts.tension ?? 1.0;

  // Distance from peak, normalized so extremes reach ±1.
  const distFromPeak = t - peak;
  const denom = distFromPeak >= 0 ? 1 - peak : peak;
  const normDist = denom > 0 ? distFromPeak / denom : 0;

  // Apply tension as a power curve on the normalized distance.
  const curved = Math.pow(Math.abs(normDist), tension) * Math.sign(normDist);

  // Cosine bell over the curved normalized distance.
  return floor + (1 - floor) * Math.cos((curved * Math.PI) / 2);
}

// ── On-fill contrast solver ─────────────────────────────────────────
// Moved to ./onFill (P12 S2): solveOnFill is now dual-metric (WCAG + APCA)
// with hasSolvableOnFill / clampFillToSolvable companions.
