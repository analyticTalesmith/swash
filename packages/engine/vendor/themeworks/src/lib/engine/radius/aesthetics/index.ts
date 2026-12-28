/**
 * Aesthetic modifiers — public entry.
 *
 * Composes per-corner perturbation modifiers (jitter / irregularity)
 * before the corner-style dispatcher emits CSS. Compile pipeline calls
 * `applyAestheticModifiers` once per step after `sampleCurve` resolves
 * the base value and BEFORE `applyCornerStyle` so the corner-style
 * generators see the modifier output as if it were authored that way.
 *
 * Spec: .claude/docs/planning/tools/radius.md §3.2 (universal params),
 * §1.2 module inventory, §14 F6 slice.
 *
 * Module layout (F6):
 *
 *   jitter.ts         — Per-corner asymmetric perturbation, intensity in
 *                       [0, 1], bounded ±50% × intensity × base.
 *   irregularity.ts   — Lawful low-amplitude correlated variation; no
 *                       user knob in the current schema; available for
 *                       authoring tools and future spec evolutions.
 *
 * Design notes:
 *
 *  - Each modifier draws from an independent RNG sequence at the same
 *    `(seed, stepId)` via a per-modifier salt in the seed mix. This
 *    preserves the spec §3.5.2 stability contract — `organic-1/2/3`
 *    output stays byte-equivalent whether or not jitter / irregularity
 *    is also active.
 *  - The cold-start path (`jitter = 0`) is a hard no-op: the input
 *    `RadiusStepValue` is returned by reference, so presets without
 *    jitter produce IDENTICAL compile output to pre-F6.
 *  - Organic step values pass through every modifier verbatim — the
 *    organic generator already carries deterministic per-corner
 *    asymmetry.
 *  - The `organic` corner-style skips modifier application entirely
 *    (handled by `compile.ts` so the corner-style generator stays the
 *    sole source of organic shorthand).
 */

import { applyJitter } from "./jitter";
import type {
  CornerStyle,
  RadiusStepId,
  RadiusStepValue,
  RadiusUniversalParams,
} from "../types";

export { applyJitter, JITTER_MAX_FRACTION } from "./jitter";
export { applyIrregularity, IRREGULARITY_AMPLITUDE } from "./irregularity";

export interface ApplyAestheticsInput {
  value: RadiusStepValue;
  universal: RadiusUniversalParams;
  stepId: RadiusStepId;
  /**
   * Active corner style. `organic` corner-style skips aesthetic modifier
   * application — the organic generator already produces deterministic
   * per-corner variation and stacking jitter on top would double-irregular
   * the output. Other styles run modifiers normally.
   */
  cornerStyle: CornerStyle;
}

/**
 * Apply the active aesthetic modifiers to a single step value. Currently
 * dispatches:
 *
 *  - jitter when `universal.jitter > 0` and `cornerStyle !== 'organic'`.
 *  - irregularity is NOT auto-applied (no schema knob); call
 *    `applyIrregularity` directly when needed.
 *
 * No-op cases return the input by reference so the compile pipeline stays
 * byte-equivalent at `jitter = 0`:
 *
 *  - `universal.jitter <= 0` -> input returned unchanged.
 *  - `cornerStyle === 'organic'` -> input returned unchanged (the
 *    organic generator owns per-corner variation).
 */
export function applyAestheticModifiers(
  input: ApplyAestheticsInput,
): RadiusStepValue {
  const { value, universal, stepId, cornerStyle } = input;

  // Organic corner-style — let the corner-style generator handle the
  // per-corner variation. Modifiers would compose unpredictably with
  // organic's percentage shorthand.
  if (cornerStyle === "organic") return value;

  // Jitter is the only knobbed modifier in the current schema.
  if (universal.jitter > 0) {
    return applyJitter(
      value,
      universal.jitter,
      universal.irregularitySeed,
      stepId,
    );
  }

  return value;
}
