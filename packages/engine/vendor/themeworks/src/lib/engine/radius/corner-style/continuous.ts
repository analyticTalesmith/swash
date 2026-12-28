/**
 * Corner-style generator — continuous (squircle).
 *
 * Apple HIG's distinguishing feature. Emits the standard `border-radius`
 * (so browsers without `corner-shape` support degrade gracefully to
 * circular corners) PLUS a `corner-shape: superellipse(N)` declaration
 * with a Webkit-prefix twin for older Safari per spec §3.5.1 / §10.2.
 *
 * The squircle factor itself isn't emitted per-step — it's a snapshot-level
 * value (`universal.squircleFactor`) surfaced by the dispatcher index as a
 * `CornerShapeBlock` so compile.ts can emit
 * `--{prefix}-sem-corner-squircle-factor: N` once per output.
 *
 * Spec: .claude/docs/planning/tools/radius.md §3.5, §3.5.1, §9.2.1, §10.2.
 */

import { renderStepValue } from "../shared/render-step-value";
import type { RadiusStepValue } from "../types";
import type { CornerShapeBlock, CornerStyleDecls } from "./types";

/**
 * Default squircle factor when `cornerStyle === 'continuous'` and the
 * snapshot fails to supply one. Spec §3.3.3 + §3.5: Apple HIG ships 2.5.
 * The Zod schema requires the field when cornerStyle is continuous, but the
 * compile path runs against TypeScript types (the schema may have been
 * bypassed by an internal caller). Clamp to the spec's [2, 4] range either
 * way; values outside that range get snapped per spec §11 ("Squircle factor
 * out of range").
 */
export const DEFAULT_SQUIRCLE_FACTOR = 2.5;
const SQUIRCLE_MIN = 2;
const SQUIRCLE_MAX = 4;

/**
 * Per-step output. Same as uniform — the step value renders as a px (or
 * whatever the authored kind dictates) string; the squircle declaration
 * is global per snapshot, not per step.
 */
export function applyContinuous(value: RadiusStepValue): CornerStyleDecls {
  return { borderRadius: renderStepValue(value) };
}

/**
 * Build the snapshot-level squircle block. compile.ts calls this once per
 * compile when `cornerStyle === 'continuous'` and emits the resulting
 * declarations alongside the ref tokens.
 */
export function buildCornerShape(
  squircleFactor: number | undefined,
): CornerShapeBlock {
  const raw =
    typeof squircleFactor === "number"
      ? squircleFactor
      : DEFAULT_SQUIRCLE_FACTOR;
  const factor = clamp(raw, SQUIRCLE_MIN, SQUIRCLE_MAX);
  return {
    factor,
    cssDeclaration: `corner-shape: superellipse(${factor})`,
    webkitCssDeclaration: `-webkit-corner-shape: superellipse(${factor})`,
  };
}

function clamp(n: number, min: number, max: number): number {
  if (!Number.isFinite(n)) return DEFAULT_SQUIRCLE_FACTOR;
  if (n < min) return min;
  if (n > max) return max;
  return n;
}
