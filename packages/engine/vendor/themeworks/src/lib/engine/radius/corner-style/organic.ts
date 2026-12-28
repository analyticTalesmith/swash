/**
 * Corner-style generator — organic (percentage-blob).
 *
 * Emits the CSS percentage shorthand (`30% 70% 70% 30% / 30% 30% 70% 70%`)
 * that produces a blob-like rounded shape. Used by Cottagecore / biophilic
 * / wabi-sabi aesthetics per spec §3.5 and §3.4.1.
 *
 * Determinism contract (spec §3.5.2):
 *
 *  - Same `(irregularitySeed, stepId)` -> identical 8-percentage output.
 *  - Default seed `12345` reproduces the UDS-canonical organic-1/2/3 values
 *    referenced in §9.2.1 when the snapshot's step list maps to them.
 *  - Reroll = new seed; URL-shareable because the seed is part of the
 *    snapshot's universal params.
 *
 * Algorithm:
 *
 *  1. Mix `irregularitySeed` with a stable per-step hash so different steps
 *     get distinct blobs even at a single seed.
 *  2. Run mulberry32 (small, fast, deterministic, no Math.random) to draw
 *     eight numbers in [0, 1).
 *  3. Map each pair to the spec's `(low, high)` band: percentages live in
 *     [20%, 80%] so the shape stays round-ish and never degenerates into a
 *     pointy spike. Opposite corners use mirrored percentages (`a` and
 *     `100 - a`) to preserve visual balance; the spec's organic-1 example
 *     (`30% 70% 70% 30% / 30% 30% 70% 70%`) follows this pattern.
 *
 * When a step is already authored as `kind: 'organic'`, the verbatim
 * shorthand is passed through — designers can hand-author specific blobs.
 *
 * Spec: .claude/docs/planning/tools/radius.md §3.5 (organic row), §3.5.2
 * (determinism), §9.2.1 (organic emission), §11 (organic shorthand parse
 * failure -> default).
 */

import { createPRNG } from "../../prng";
import { renderStepValue } from "../shared/render-step-value";
import type { RadiusStepValue, RadiusStepId } from "../types";
import type { CornerStyleDecls } from "./types";

/**
 * Percentage band the blob generator stays inside. 20-80 keeps corners
 * recognizably round; anything narrower flattens the blob to a near-circle
 * and anything wider produces spikes. Mirrored between opposite corners.
 */
const BLOB_MIN_PCT = 20;
const BLOB_MAX_PCT = 80;

/** Pill stays pill in organic mode — spec exempts. */
const PILL_THRESHOLD_PX = 9999;

export function applyOrganic(
  value: RadiusStepValue,
  irregularitySeed: number,
  stepId: RadiusStepId,
): CornerStyleDecls {
  if (value.kind === "organic") {
    // Authored verbatim — pass through.
    return { borderRadius: value.shorthand };
  }
  if (value.kind === "uniform" && value.px >= PILL_THRESHOLD_PX) {
    return { borderRadius: renderStepValue(value) };
  }
  // For any uniform / asymmetric step under organic mode, generate a
  // deterministic blob keyed on (seed, stepId).
  const shorthand = generateOrganicShorthand(irregularitySeed, stepId);
  return { borderRadius: shorthand };
}

/**
 * Generate the 8-percentage shorthand for a given (seed, step). Exposed for
 * tests so determinism can be asserted without going through the dispatcher.
 */
export function generateOrganicShorthand(
  irregularitySeed: number,
  stepId: RadiusStepId,
): string {
  const mixed = mixSeed(irregularitySeed, stepId);
  const rng = createPRNG(mixed);
  // Four "primary" percentages for the X-axis corners (TL, TR, BR, BL).
  const xA = pctInBand(rng());
  const xB = pctInBand(rng());
  // Their Y-axis counterparts (after the `/`).
  const yA = pctInBand(rng());
  const yB = pctInBand(rng());
  // Opposite corners mirror to preserve visual balance (matches the
  // spec's organic-1 example: `30% 70% 70% 30% / ...`).
  const tlX = xA;
  const trX = 100 - xA;
  const brX = 100 - xA;
  const blX = xA;
  const tlY = yA;
  const trY = yA;
  const brY = 100 - yA;
  const blY = 100 - yA;
  // xB / yB are reserved for future variant rotation; held out so the
  // organic-2 / organic-3 named variants in F6 can branch off the same
  // RNG sequence without changing organic-1 outputs (spec §3.5.2 stability
  // contract).
  void xB;
  void yB;
  return `${tlX}% ${trX}% ${brX}% ${blX}% / ${tlY}% ${trY}% ${brY}% ${blY}%`;
}

/**
 * Map a float in [0, 1) onto an integer percentage inside [BLOB_MIN_PCT,
 * BLOB_MAX_PCT]. Integer percentages keep the emitted CSS readable and
 * stable across formatter passes.
 */
function pctInBand(r: number): number {
  return Math.round(BLOB_MIN_PCT + r * (BLOB_MAX_PCT - BLOB_MIN_PCT));
}

/**
 * Stable per-step hash mixed with the irregularity seed. FNV-1a 32-bit over
 * the step id ASCII bytes -> XOR'd into the seed -> a 32-bit unsigned int
 * suitable for mulberry32 input.
 */
function mixSeed(seed: number, stepId: RadiusStepId): number {
  let h = 0x811c9dc5; // FNV offset basis (32-bit)
  for (let i = 0; i < stepId.length; i++) {
    h ^= stepId.charCodeAt(i);
    // FNV-1a prime multiplication, kept in 32-bit via Math.imul.
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  // Mix the seed in. >>> 0 keeps everything unsigned 32-bit.
  return ((seed >>> 0) ^ h) >>> 0;
}
