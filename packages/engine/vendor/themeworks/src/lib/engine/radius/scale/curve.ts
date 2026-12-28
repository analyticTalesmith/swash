/**
 * Radius engine — curve sampling.
 *
 * Spec: .claude/docs/planning/tools/radius.md §3.6 (curve shape semantics).
 *
 * Three curve shapes:
 *  - linear: step_value = step_index * base (per-system base derived from
 *    the gap between step 100 and step 200 — Material has base=4, Fluent
 *    has base=2, etc.). Pill always overrides curve math.
 *  - geometric: step_value = base * ratio^step_index. Tight at small,
 *    generous at large. Pill always exempt.
 *  - authored: each step's explicit value is taken from the preset's table
 *    verbatim — no formula. Carbon's collapsed mid-steps and Apple HIG's
 *    non-linear progression use this mode.
 *
 * Pill is ALWAYS taken from `universal.pillValuePx` regardless of curve
 * shape (spec §3.6: "pill is always exempt from curve math").
 *
 * F2 ships the `authored` path fully (since all 10 presets author their
 * values). `linear` and `geometric` interpolate intermediate steps at
 * step count 9 and otherwise drive custom-curve preview.
 */

import type {
  CanonicalStepId,
  RadiusCurveShape,
  RadiusStepId,
  RadiusStepValue,
} from "../types";

/** Numeric ordering for canonical steps used by interpolation. */
const STEP_ORDER: Record<CanonicalStepId, number> = {
  "0": 0,
  "100": 1,
  "200": 2,
  "300": 3,
  "400": 4,
  "500": 5,
  pill: 6,
};

/** Inverse — index back to step id, used by sample-by-index helpers. */
const ORDER_TO_STEP: ReadonlyArray<CanonicalStepId> = [
  "0",
  "100",
  "200",
  "300",
  "400",
  "500",
  "pill",
];

/**
 * Result of curve sampling — the value at each step in the active list.
 * For F2's authored-mode presets, the value is the preset's literal
 * entry; for linear / geometric modes it's the formula output.
 */
export interface SampledCurve {
  /** Map of step id -> RadiusStepValue. Includes the pill step. */
  values: Record<RadiusStepId, RadiusStepValue>;
}

export interface CurveSampleInput {
  curveShape: RadiusCurveShape;
  /** Authored values — used when curveShape='authored', and as the source
   *  for non-pill anchors when interpolating intermediate steps. */
  authored: Record<CanonicalStepId, RadiusStepValue>;
  /** The active step list to populate (includes intermediates at count 9). */
  activeSteps: readonly RadiusStepId[];
  /** Pill value always overrides; sourced from `universal.pillValuePx`. */
  pillValuePx: number;
  /** Only consulted when `curveShape === 'geometric'`. */
  geometricRatio?: number;
}

/** Extract a px value from a step value, defaulting non-uniform shapes to 0. */
function asPx(value: RadiusStepValue): number {
  if (value.kind === "uniform") return value.px;
  if (value.kind === "asymmetric") return Math.max(...value.corners);
  if (value.kind === "asymmetric8") return Math.max(...value.corners);
  return 0;
}

/**
 * Sample the curve at every active step. Authored mode returns the literal
 * preset values for canonical steps; intermediates at step count 9 are
 * interpolated linearly between adjacent canonical steps.
 *
 * Linear and geometric modes compute from the formula; the authored values
 * supply the anchor at step 100 (linear's base) or step 0/100 (geometric's
 * seed). Pill is taken from `pillValuePx` regardless.
 */
export function sampleCurve(input: CurveSampleInput): SampledCurve {
  const out: Record<string, RadiusStepValue> = {};
  for (const stepId of input.activeSteps) {
    out[stepId] = sampleAtStep(stepId, input);
  }
  return { values: out as Record<RadiusStepId, RadiusStepValue> };
}

function sampleAtStep(
  stepId: RadiusStepId,
  input: CurveSampleInput,
): RadiusStepValue {
  if (stepId === "pill") {
    return { kind: "uniform", px: input.pillValuePx };
  }
  if (input.curveShape === "authored") {
    return sampleAuthored(stepId, input.authored);
  }
  if (input.curveShape === "linear") {
    return { kind: "uniform", px: sampleLinear(stepId, input.authored) };
  }
  return {
    kind: "uniform",
    px: sampleGeometric(stepId, input.authored, input.geometricRatio ?? 1.6),
  };
}

/**
 * Authored sampling: canonical steps return the preset literal; intermediate
 * steps interpolate linearly between the two flanking canonical steps.
 */
function sampleAuthored(
  stepId: RadiusStepId,
  authored: Record<CanonicalStepId, RadiusStepValue>,
): RadiusStepValue {
  if (stepId in authored) {
    return authored[stepId as CanonicalStepId];
  }
  // Intermediate step. Interpolate linearly between adjacent canonical steps.
  const flank = adjacentCanonicalFlank(stepId);
  if (!flank) return { kind: "uniform", px: 0 };
  const lowerPx = asPx(authored[flank.lower]);
  const upperPx = asPx(authored[flank.upper]);
  const px = Math.round((lowerPx + upperPx) / 2);
  return { kind: "uniform", px };
}

/**
 * Linear sampling: step_value = step_index * base, where base is the gap
 * between authored step 0 and step 100.
 */
function sampleLinear(
  stepId: RadiusStepId,
  authored: Record<CanonicalStepId, RadiusStepValue>,
): number {
  const base = asPx(authored["100"]) - asPx(authored["0"]);
  const index = stepIndex(stepId);
  return Math.max(0, Math.round(asPx(authored["0"]) + index * base));
}

/**
 * Geometric sampling: step_value = base * ratio^index.
 * base = max(authored 100 px, 1). Step 0 is always 0.
 */
function sampleGeometric(
  stepId: RadiusStepId,
  authored: Record<CanonicalStepId, RadiusStepValue>,
  ratio: number,
): number {
  const index = stepIndex(stepId);
  if (index === 0) return 0;
  const base = Math.max(asPx(authored["100"]), 1);
  return Math.max(0, Math.round(base * Math.pow(ratio, index - 1)));
}

/**
 * Continuous index across the active step list (non-pill).
 * 0 -> 0, 50 -> 0.5, 100 -> 1, 200 -> 2, 250 -> 2.5, 300 -> 3, 350 -> 3.5,
 * 400 -> 4, 450 -> 4.5, 500 -> 5.
 */
function stepIndex(stepId: RadiusStepId): number {
  switch (stepId) {
    case "0":
      return 0;
    case "50":
      return 0.5;
    case "100":
      return 1;
    case "200":
      return 2;
    case "250":
      return 2.5;
    case "300":
      return 3;
    case "350":
      return 3.5;
    case "400":
      return 4;
    case "450":
      return 4.5;
    case "500":
      return 5;
    case "pill":
      return Number.POSITIVE_INFINITY;
  }
}

/** Two canonical steps flanking an intermediate step id (50/250/350/450). */
function adjacentCanonicalFlank(
  stepId: RadiusStepId,
): { lower: CanonicalStepId; upper: CanonicalStepId } | null {
  switch (stepId) {
    case "50":
      return { lower: "0", upper: "100" };
    case "250":
      return { lower: "200", upper: "300" };
    case "350":
      return { lower: "300", upper: "400" };
    case "450":
      return { lower: "400", upper: "500" };
    default:
      return null;
  }
}

/** Exported for tests that need to inspect the canonical ordering. */
export const __CURVE_INTERNALS = { STEP_ORDER, ORDER_TO_STEP };
