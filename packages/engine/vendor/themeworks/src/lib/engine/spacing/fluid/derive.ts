/**
 * Spacing engine — per-step fluid derivation.
 *
 * Spec: .claude/docs/planning/tools/spacing.md §3.6 (fluid mode) + §3.7
 * (anchors & default heuristic).
 *
 * Composes the shared `fluid-clamp/` primitive (spec §1.2 source-of-truth
 * for clamp math). This module is the spacing-tuned wrapper: anchor
 * defaults, snap-to-grain, and emission of the canonical clamp() string.
 *
 * Key invariants:
 *  - Default heuristic per spec §3.7: anchorMin = value × 0.75, anchorMax
 *    = value × 1.25, both snapped to the 0.125rem grain.
 *  - Slope is derived by `buildFluidClamp` (not surfaced as a tunable —
 *    spec §3.7 explicitly rejects slope-as-author-knob).
 *  - When anchorMin >= anchorMax (degenerate spread), the result still
 *    renders a valid clamp() string — the caller's responsibility to gate
 *    fluid-on for steps where it makes sense (e.g., value > 0).
 */

import { buildFluidClamp } from "../../fluid-clamp";
import { snapToGrain } from "../fixed/snap";
import type { SpacingFluidAnchors } from "../types";

/** Default fluid viewport min in rem per spec §3.2 (20rem = 320px). */
export const DEFAULT_FLUID_VIEWPORT_MIN_REM = 20;
/** Default fluid viewport max in rem per spec §3.2 (90rem = 1440px). */
export const DEFAULT_FLUID_VIEWPORT_MAX_REM = 90;
/** Default lower-anchor multiplier per spec §3.7. */
export const DEFAULT_ANCHOR_MIN_FACTOR = 0.75;
/** Default upper-anchor multiplier per spec §3.7. */
export const DEFAULT_ANCHOR_MAX_FACTOR = 1.25;

/**
 * The derived clamp shape for a fluid step. Mirrors the shared
 * `fluid-clamp/` lexicon plus the per-step anchors so callers can render
 * the canonical string OR evaluate the curve at any viewport.
 */
export interface SpacingClampShape {
  /** Anchor at viewport-min (rem). */
  anchorMin: number;
  /** Anchor at viewport-max (rem). */
  anchorMax: number;
  /** Viewport-min the anchors were derived against (rem). */
  viewportMin: number;
  /** Viewport-max the anchors were derived against (rem). */
  viewportMax: number;
  /** Canonical CSS clamp() string. */
  css: string;
}

/**
 * Derive the default per-step anchors via the spec §3.7 heuristic:
 * ×0.75 / ×1.25 of the fixed value, snapped to 0.125rem grain.
 */
export function defaultAnchorsForValue(value: number): SpacingFluidAnchors {
  return {
    min: snapToGrain(value * DEFAULT_ANCHOR_MIN_FACTOR),
    max: snapToGrain(value * DEFAULT_ANCHOR_MAX_FACTOR),
  };
}

export interface DeriveClampInput {
  /** The fixed step value in rem; used to derive default anchors. */
  value: number;
  /** Optional explicit anchors; when absent, defaults derive from `value`. */
  anchors?: SpacingFluidAnchors;
  /** Viewport min in rem (default 20rem = 320px per spec §3.2). */
  viewportMin?: number;
  /** Viewport max in rem (default 90rem = 1440px per spec §3.2). */
  viewportMax?: number;
}

/**
 * Per-step fluid derivation: a fixed value + (optional) anchors + viewport
 * pair -> a `SpacingClampShape` carrying the canonical CSS clamp() string.
 *
 * Defaults follow spec §3.7: anchorMin = value × 0.75, anchorMax = value
 * × 1.25, both snapped to the 0.125rem grain. Viewport bounds default to
 * 20rem / 90rem per spec §3.2.
 */
export function deriveClamp(input: DeriveClampInput): SpacingClampShape {
  const viewportMin = input.viewportMin ?? DEFAULT_FLUID_VIEWPORT_MIN_REM;
  const viewportMax = input.viewportMax ?? DEFAULT_FLUID_VIEWPORT_MAX_REM;
  const anchors = input.anchors ?? defaultAnchorsForValue(input.value);

  const css = buildFluidClamp({
    sizeMin: anchors.min,
    sizeMax: anchors.max,
    viewportMin,
    viewportMax,
  });

  return {
    anchorMin: anchors.min,
    anchorMax: anchors.max,
    viewportMin,
    viewportMax,
    css,
  };
}
