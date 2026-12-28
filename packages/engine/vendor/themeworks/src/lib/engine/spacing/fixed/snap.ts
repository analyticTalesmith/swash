/**
 * Spacing engine — snap-to-pixel-grid helpers.
 *
 * Spec: .claude/docs/planning/tools/spacing.md §3.4 + §3.5 ("rounded to
 * 0.125rem grain") + §10.2 ("step 0 always emits as 0").
 *
 * Two snap helpers:
 *
 *  1. `snapToGrain` — snap a rem value to the 0.125rem grain. This is the
 *     human-readable step-grain (matches the smallest baseline unit). Used
 *     by the density modifier (cozy = ×0.875, compact = ×0.75) to keep
 *     output values on a clean ladder.
 *
 *  2. `remToPxAtRoot` — convert a rem value to its px equivalent at a
 *     given root font size. Used by the preview UI's px mirror column.
 *     Pure arithmetic; no integer rounding here so the caller can decide.
 *
 *  3. `snapToPxAtRoot` — round a rem value to the nearest integer pixel
 *     boundary at a given root font size, then convert back to rem. Used
 *     when the designer wants the generated value to land cleanly on a
 *     pixel grid at common viewport roots (16px / 14px / 18px).
 *
 * All snaps are deterministic — same input -> same output.
 */

/** Snap grain per spec §3.5: 0.125rem (= 2px at 16px root). */
export const SNAP_GRAIN_REM = 0.125;

/** Default root font size for px conversions (16px CSS spec default). */
export const DEFAULT_ROOT_PX = 16;

/**
 * Snap a rem value to the 0.125rem grain. Negative inputs clamp to 0.
 *
 * Uses banker's-safe rounding (round half away from zero) to keep behavior
 * predictable across the density-modifier math (e.g., 0.4375 * 0.875 ~=
 * 0.382 -> snap to 0.375 not 0.5).
 */
export function snapToGrain(
  rem: number,
  grain: number = SNAP_GRAIN_REM,
): number {
  if (!Number.isFinite(rem) || rem <= 0) return 0;
  if (grain <= 0) return rem;
  const snapped = Math.round(rem / grain) * grain;
  // Floating-point cleanup: avoid 0.6000000000000001 style artifacts.
  return Number(snapped.toFixed(6));
}

/**
 * Convert a rem value to its px equivalent at a given root font size.
 * Pure multiplication; no rounding.
 */
export function remToPxAtRoot(
  rem: number,
  rootPx: number = DEFAULT_ROOT_PX,
): number {
  if (!Number.isFinite(rem) || !Number.isFinite(rootPx) || rootPx <= 0)
    return 0;
  return rem * rootPx;
}

/**
 * Snap a rem value so it lands on an integer-px boundary at the given root
 * font size, then convert back to rem.
 *
 * Useful when a designer wants generated values to render cleanly at common
 * viewport roots. At 16px root, snapping 0.43rem -> 0.4375rem -> 7px (clean
 * integer). At 14px root, snapping 0.5rem -> 0.5rem -> 7px (already clean).
 */
export function snapToPxAtRoot(
  rem: number,
  rootPx: number = DEFAULT_ROOT_PX,
): number {
  if (!Number.isFinite(rem) || rem <= 0) return 0;
  if (!Number.isFinite(rootPx) || rootPx <= 0) return rem;
  const px = Math.round(rem * rootPx);
  return Number((px / rootPx).toFixed(6));
}

/**
 * Apply Material 3 density-modifier multiplier (spec §3.5), snapped to
 * grain. `factor` is 0.875 for cozy, 0.75 for compact.
 *
 * Steps >700 are unaffected by density per spec — the caller decides which
 * steps to multiply; this is a value-level helper.
 */
export function applyDensityFactor(
  rem: number,
  factor: number,
  grain: number = SNAP_GRAIN_REM,
): number {
  if (!Number.isFinite(rem) || rem <= 0) return 0;
  if (!Number.isFinite(factor) || factor <= 0) return 0;
  return snapToGrain(rem * factor, grain);
}
