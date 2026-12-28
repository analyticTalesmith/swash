/**
 * Spacing engine — curve sampling for the fixed scale.
 *
 * Spec: .claude/docs/planning/tools/spacing.md §3.4 (curve shape
 * semantics).
 *
 * Three curve shapes, with the curve shape owning the ladder:
 *  - linear:    step_value = baseline_unit × STEP_ORDER[step]. Pure
 *               formula; authored values discarded. Computes a value for
 *               every step in the active list (canonical + intermediates).
 *  - geometric: step_value = baseline_unit × ratio^(STEP_ORDER[step] - 1).
 *               Same contract as linear — pure formula.
 *  - authored:  each step's explicit value comes from the preset's `steps`
 *               table verbatim. Intermediates (step count 25) interpolate
 *               linearly between flanking canonical anchors. Sparse-coverage
 *               presets (Apple HIG) leave canonical gaps unfilled.
 *
 * Step 0 is always 0 regardless of curve shape (spec §10.2: "Step 0 always
 * emits as 0 regardless of system").
 *
 * Spec §3.4: "Toggling back from `authored` to `linear` / `geometric`
 * recomputes from the formula; authored values are discarded." Because of
 * this contract, named presets that ship per-step tables that don't fit a
 * formula (Tailwind / Material 3 / Apple HIG) declare `curveShape:
 * "authored"`. Picking "Linear" or "Geometric" in the UI is an explicit
 * opt-out of the named system's ladder.
 */

import type {
  CanonicalSpacingStepId,
  SpacingCurveShape,
  SpacingStepId,
} from "../types";
import { STEP_ORDER } from "./steps";
import { snapToGrain } from "./snap";

/**
 * Result of curve sampling — the rem value at each step in the active
 * list. For F1c's authored-mode presets, the value is the preset literal;
 * for linear / geometric modes it's the formula output.
 */
export interface SampledFixedCurve {
  /** Map of step id -> rem value. Steps not in the active list don't emit. */
  values: Partial<Record<SpacingStepId, number>>;
}

export interface CurveSampleInput {
  curveShape: SpacingCurveShape;
  /** Per-step authored values (rem). Used when curveShape='authored' and
   *  as anchors for intermediate-step interpolation. Steps not in the
   *  authored map are unset; intermediates without flanks return 0. */
  authored: Partial<Record<CanonicalSpacingStepId, number>>;
  /** The active step list to populate. */
  activeSteps: readonly SpacingStepId[];
  /** Baseline unit (rem) — used by linear mode. Default 0.25rem. */
  baselineUnit: number;
  /** Only consulted when `curveShape === 'geometric'`. */
  geometricRatio?: number;
}

/**
 * Sample the curve at every active step. Authored mode returns the literal
 * preset values for canonical steps; intermediates at step count 25 are
 * interpolated linearly between adjacent canonical steps.
 *
 * Linear and geometric modes compute from the formula; the authored values
 * supply per-system anchors where applicable.
 */
export function sampleCurve(input: CurveSampleInput): SampledFixedCurve {
  const out: Partial<Record<SpacingStepId, number>> = {};
  for (const stepId of input.activeSteps) {
    const value = sampleAtStep(stepId, input);
    if (value !== null) {
      out[stepId] = value;
    }
  }
  return { values: out };
}

function sampleAtStep(
  stepId: SpacingStepId,
  input: CurveSampleInput,
): number | null {
  if (stepId === "0") return 0;

  // Curve shape owns the ladder. Spec §3.4: "Toggling back from `authored`
  // to `linear` / `geometric` recomputes from the formula; authored values
  // are discarded."
  //   - authored:           preset table is source of truth; canonical steps
  //                         return preset literals, intermediates interpolate
  //                         between flanking canonical anchors. Sparse
  //                         coverage (e.g., Apple HIG) leaves gaps.
  //   - linear / geometric: formula owns every step. Authored values are
  //                         ignored; sparse coverage is filled in.
  if (input.curveShape === "authored") {
    return sampleAuthored(stepId, input.authored);
  }

  if (input.curveShape === "linear") {
    return sampleLinear(stepId, input.baselineUnit);
  }

  return sampleGeometric(
    stepId,
    input.baselineUnit,
    input.geometricRatio ?? 1.5,
  );
}

/**
 * Authored sampling: canonical steps return the preset literal; intermediate
 * steps interpolate linearly between the two flanking canonical steps. If
 * a flank is unbound (e.g., Apple HIG's missing canonical steps), the
 * intermediate returns null and is skipped from the active list.
 */
function sampleAuthored(
  stepId: SpacingStepId,
  authored: Partial<Record<CanonicalSpacingStepId, number>>,
): number | null {
  if (isCanonicalStep(stepId)) {
    const val = authored[stepId];
    return val !== undefined ? val : null;
  }
  // Intermediate step. Interpolate linearly between adjacent canonical
  // steps in the authored map.
  const flank = adjacentCanonicalFlank(stepId);
  if (!flank) return null;
  const lower = authored[flank.lower];
  const upper = authored[flank.upper];
  if (lower === undefined || upper === undefined) return null;
  return snapToGrain((lower + upper) / 2);
}

/**
 * Linear sampling: step_value = baseline_unit × index_factor. Spec §3.4
 * documents a piecewise rule (×0.5 for first 4 steps then ×normalize); F1c
 * uses the simpler `index × baseline` rule which matches Tailwind's actual
 * ladder (0, 0.125, 0.25, 0.5, 0.75, 1, 1.25...) when seeded from the
 * canonical step ordinals. Authored presets override per step; this branch
 * is for custom-curve preview where no authored value exists.
 */
function sampleLinear(stepId: SpacingStepId, baselineUnit: number): number {
  if (!isCanonicalStep(stepId)) {
    // Intermediate step (step count 25). Interpolate via index ratio.
    const flank = adjacentCanonicalFlank(stepId);
    if (!flank) return 0;
    const lowerIndex = STEP_ORDER[flank.lower];
    const upperIndex = STEP_ORDER[flank.upper];
    const midIndex = (lowerIndex + upperIndex) / 2;
    return snapToGrain(baselineUnit * midIndex);
  }
  const index = STEP_ORDER[stepId];
  return snapToGrain(baselineUnit * index);
}

/**
 * Geometric sampling: step_value = baseline_unit × ratio^index.
 * Step 0 is always 0.
 */
function sampleGeometric(
  stepId: SpacingStepId,
  baselineUnit: number,
  ratio: number,
): number {
  if (!isCanonicalStep(stepId)) {
    const flank = adjacentCanonicalFlank(stepId);
    if (!flank) return 0;
    const lowerIndex = STEP_ORDER[flank.lower];
    const upperIndex = STEP_ORDER[flank.upper];
    const midIndex = (lowerIndex + upperIndex) / 2;
    if (midIndex === 0) return 0;
    return snapToGrain(baselineUnit * Math.pow(ratio, midIndex - 1));
  }
  const index = STEP_ORDER[stepId];
  if (index === 0) return 0;
  return snapToGrain(baselineUnit * Math.pow(ratio, index - 1));
}

/** Returns true if the step id is one of the 17 canonical step ids. */
export function isCanonicalStep(
  stepId: SpacingStepId,
): stepId is CanonicalSpacingStepId {
  return stepId in STEP_ORDER;
}

/**
 * Two canonical steps flanking an intermediate step id from the 25-step
 * insertion set ({25, 75, 150, 250, 350, 450, 550, 650, 750}).
 *
 * Returns null for steps that are themselves canonical OR not insertable.
 */
function adjacentCanonicalFlank(
  stepId: SpacingStepId,
): { lower: CanonicalSpacingStepId; upper: CanonicalSpacingStepId } | null {
  switch (stepId) {
    case "25":
      return { lower: "0", upper: "50" };
    case "75":
      return { lower: "50", upper: "100" };
    case "150":
      return { lower: "100", upper: "200" };
    case "250":
      return { lower: "200", upper: "300" };
    case "350":
      return { lower: "300", upper: "400" };
    case "450":
      return { lower: "400", upper: "500" };
    case "550":
      return { lower: "500", upper: "600" };
    case "650":
      return { lower: "600", upper: "700" };
    case "750":
      return { lower: "700", upper: "800" };
    default:
      return null;
  }
}
