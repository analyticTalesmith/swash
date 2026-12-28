/**
 * Spacing engine - compile.
 *
 * F1c implemented the fixed reference scale + 5 preset systems + semantic
 * tier (t-shirt alias) emission. F1d extends with the fluid scale: per-step
 * `clamp()` reference tokens (`--tw-ref-spacing-fluid-<step>`) and matching
 * t-shirt aliases (`--tw-sem-spacing-fluid-<alias>`) for steps the snapshot
 * marks `fluid = on`. Purpose tokens (F1f) and full export formats (F1m)
 * extend this in later slices.
 *
 * Spec: .claude/docs/planning/tools/spacing.md sec 9.2 (tokens emitted).
 *
 * The compile pipeline for F1d:
 *
 *  1. Resolve the active preset for the snapshot system + density.
 *  2. Sample the curve at every active step (per `universal.stepCount`).
 *     - `authored` curve returns preset values verbatim; intermediates at
 *       step count 25 interpolate linearly between flanking canonical
 *       steps.
 *     - `linear` / `geometric` compute from the formula with the preset
 *       baseline unit.
 *  3. Emit refTokens at `--tw-ref-spacing-fixed-<step>`.
 *  4. Resolve per-step fluid flags: snapshot `fluid.enabled` overrides
 *     the preset's `fluidDefaults`. For each canonical step that is
 *     fluid-on AND sampled, derive a clamp shape (default anchors
 *     ×0.75/×1.25 per spec §3.7) and emit `--tw-ref-spacing-fluid-<step>`.
 *  5. Project the preset's tshirtMap onto sampled values to produce
 *     semTokens at `--tw-sem-spacing-fixed-<alias>`. Aliases whose bound
 *     step was not sampled (Apple HIG sparse) are skipped. For aliases
 *     whose bound step is fluid-on, also emit
 *     `--tw-sem-spacing-fluid-<alias>` referencing the fluid ref token.
 *  6. compTokens stay empty - purpose tokens (card-inset, section-gap,
 *    etc.) land in semTokens per spec sec 9.2.4, but F1f authors them.
 */

import type {
  CanonicalSpacingStepId,
  CompiledSpacingOutput,
  SpacingFluidAnchors,
  SpacingPreset,
  SpacingSnapshot,
} from "./types";
import { sampleCurve, isCanonicalStep } from "./fixed/curve";
import { stepIdsForCount } from "./fixed/steps";
import { aliasesBoundByPreset } from "./shared/tshirt";
import { resolvePreset, getPreset, PRESETS } from "./presets";
import {
  DEFAULT_FLUID_VIEWPORT_MAX_REM,
  DEFAULT_FLUID_VIEWPORT_MIN_REM,
  deriveClamp,
} from "./fluid/derive";

const PREFIX = "tw";

/**
 * Render a rem value as the CSS string. `0` stays `0` (CSS prefers the
 * unitless zero); positive values render as `<n>rem`. Floating-point
 * cleanup keeps output deterministic.
 */
export function renderStepValue(rem: number): string {
  if (rem === 0) return "0";
  // Limit precision to 6 dp; strip trailing zeros so 0.125 stays 0.125
  // and 1 stays 1rem (not 1.000000rem).
  const formatted = Number(rem.toFixed(6)).toString();
  return `${formatted}rem`;
}

/**
 * Project a preset onto a SpacingSnapshot. Helper for tests and the F1
 * page; the full snapshot shape (overrides, fluid flags, purpose tokens)
 * lands in F1d / F1e / F1f.
 */
export function snapshotFromPreset(
  preset: SpacingPreset,
  density?: "comfortable" | "cozy" | "compact",
): SpacingSnapshot {
  return {
    version: 1,
    system: preset.id,
    universal: preset.universal,
    ...(density ? { density } : {}),
  };
}

/**
 * Resolve the effective fluid-on flag for a canonical step given the
 * snapshot's per-step authoring and the preset's defaults.
 *
 * Precedence: snapshot.fluid.enabled[step] (when explicitly defined) wins
 * over preset.fluidDefaults[step]. Absent in both = false.
 */
function isFluidOn(
  stepId: CanonicalSpacingStepId,
  snapshot: SpacingSnapshot,
  preset: SpacingPreset,
): boolean {
  const snapshotFlag = snapshot.fluid?.enabled?.[stepId];
  if (snapshotFlag !== undefined) return snapshotFlag;
  return preset.fluidDefaults?.[stepId] === true;
}

/**
 * Pull the per-step anchors authored on the snapshot, if any. The
 * compiler falls back to the spec §3.7 default heuristic when this returns
 * undefined.
 */
function anchorsForStep(
  stepId: CanonicalSpacingStepId,
  snapshot: SpacingSnapshot,
): SpacingFluidAnchors | undefined {
  return snapshot.fluid?.anchors?.[stepId];
}

/**
 * Main compile entry. Returns ref + semantic tokens for the chosen preset
 * (with universal-param overrides applied). Component tokens land empty
 * for F1c–F1e — F1f populates purpose tokens into semTokens.
 */
export function compile(snapshot: SpacingSnapshot): CompiledSpacingOutput {
  const preset = resolvePreset(snapshot.system, snapshot.density);

  const activeSteps = stepIdsForCount(snapshot.universal.stepCount);
  const sampled = sampleCurve({
    curveShape: snapshot.universal.curveShape,
    authored: preset.steps,
    activeSteps,
    baselineUnit: snapshot.universal.baselineUnit,
    geometricRatio: snapshot.universal.geometricRatio,
  });

  const viewportMin =
    snapshot.universal.fluidViewportMin ?? DEFAULT_FLUID_VIEWPORT_MIN_REM;
  const viewportMax =
    snapshot.universal.fluidViewportMax ?? DEFAULT_FLUID_VIEWPORT_MAX_REM;

  // Reference tier — fixed: emit --tw-ref-spacing-fixed-<step> for every
  // sampled step. Steps that the preset omits (Apple HIG sparse) don't
  // appear in sampled.values when curve shape is authored — the curve
  // sampler returns null for those and we skip them here.
  const refTokens: Record<string, string> = {};
  const fluidStepIds = new Set<CanonicalSpacingStepId>();
  for (const stepId of activeSteps) {
    const value = sampled.values[stepId];
    if (value === undefined) continue;
    refTokens[`--${PREFIX}-ref-spacing-fixed-${stepId}`] =
      renderStepValue(value);

    // Reference tier — fluid: per spec §8.2.2 emit `--tw-ref-spacing-fluid-*`
    // only for canonical steps with `fluid = on`. Intermediate steps from
    // the 25-step ladder stay fixed-only in v1.
    if (!isCanonicalStep(stepId)) continue;
    if (value <= 0) continue;
    if (!isFluidOn(stepId, snapshot, preset)) continue;

    const clamp = deriveClamp({
      value,
      anchors: anchorsForStep(stepId, snapshot),
      viewportMin,
      viewportMax,
    });
    refTokens[`--${PREFIX}-ref-spacing-fluid-${stepId}`] = clamp.css;
    fluidStepIds.add(stepId);
  }

  // Semantic tier: project preset's tshirtMap onto sampled values via
  // var(--…) reference. Aliases whose bound step is not sampled (Apple
  // HIG's sparse coverage, or step count 11 trims) are skipped. For
  // aliases whose bound step is fluid-on, also emit the parallel
  // sem-spacing-fluid-<alias>.
  const semTokens: Record<string, string> = {};
  const sampledKeys = new Set(Object.keys(sampled.values));
  for (const alias of aliasesBoundByPreset(preset)) {
    const stepId = preset.tshirtMap[alias];
    if (!sampledKeys.has(stepId)) continue;
    semTokens[`--${PREFIX}-sem-spacing-fixed-${alias}`] =
      `var(--${PREFIX}-ref-spacing-fixed-${stepId})`;
    if (fluidStepIds.has(stepId)) {
      semTokens[`--${PREFIX}-sem-spacing-fluid-${alias}`] =
        `var(--${PREFIX}-ref-spacing-fluid-${stepId})`;
    }
  }

  return {
    refTokens,
    semTokens,
    compTokens: {},
  };
}

// Re-export PRESETS / getPreset so index.ts can surface them.
export { PRESETS, getPreset };
