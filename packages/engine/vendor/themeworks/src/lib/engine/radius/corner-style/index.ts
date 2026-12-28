/**
 * Corner-style dispatcher — public entry.
 *
 * `applyCornerStyle({ value, style, stepId, universal })` returns the CSS
 * declarations the compile pass should emit for a single step under the
 * snapshot's active corner style.
 *
 * Spec: .claude/docs/planning/tools/radius.md §3.5 (style catalog), §9.2.1
 * (per-style emission shapes), §10.2 (response payload's cornerShape).
 *
 * Module layout (F5):
 *
 *   uniform.ts     — pass-through; renders the step value as-is.
 *   continuous.ts  — uniform border-radius + global corner-shape block.
 *   asymmetric.ts  — 4/8-value shorthand; promotes uniform with the
 *                    spec §4.4 default pattern.
 *   organic.ts     — deterministic seeded percentage-blob shorthand.
 *
 * F6 layers jitter / irregularity modifiers on top of these generators.
 */

import { applyAsymmetric } from "./asymmetric";
import { applyContinuous, buildCornerShape } from "./continuous";
import { applyOrganic } from "./organic";
import { applyUniform } from "./uniform";
import type {
  CornerStyle,
  RadiusStepId,
  RadiusStepValue,
  RadiusUniversalParams,
} from "../types";
import type { CornerShapeBlock, CornerStyleDecls } from "./types";

export type { CornerShapeBlock, CornerStyleDecls } from "./types";
export { applyAsymmetric } from "./asymmetric";
export {
  applyContinuous,
  buildCornerShape,
  DEFAULT_SQUIRCLE_FACTOR,
} from "./continuous";
export { applyOrganic, generateOrganicShorthand } from "./organic";
export { applyUniform } from "./uniform";

export interface ApplyCornerStyleInput {
  value: RadiusStepValue;
  style: CornerStyle;
  stepId: RadiusStepId;
  universal: RadiusUniversalParams;
}

/**
 * Dispatch a per-step radius value through the active corner-style
 * generator. Returns `{ borderRadius }` — the snapshot-level squircle
 * block (for continuous mode) is fetched separately via `buildCornerShape`
 * because it is emitted once per output, not per step.
 */
export function applyCornerStyle(
  input: ApplyCornerStyleInput,
): CornerStyleDecls {
  const { value, style, stepId, universal } = input;
  switch (style) {
    case "uniform":
      return applyUniform(value);
    case "continuous":
      return applyContinuous(value);
    case "asymmetric":
      return applyAsymmetric(value);
    case "organic":
      return applyOrganic(value, universal.irregularitySeed, stepId);
  }
}

/**
 * Returns the snapshot-level squircle block when the active style is
 * `continuous`, or `undefined` otherwise. compile.ts uses this to decide
 * whether to emit the `--<prefix>-sem-corner-squircle-factor` token.
 */
export function maybeBuildCornerShape(
  style: CornerStyle,
  universal: RadiusUniversalParams,
): CornerShapeBlock | undefined {
  if (style !== "continuous") return undefined;
  return buildCornerShape(universal.squircleFactor);
}
