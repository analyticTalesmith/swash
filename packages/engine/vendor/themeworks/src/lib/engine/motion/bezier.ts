/**
 * Bezier math + validation helpers.
 *
 * Per spec §3.2.2: `x1, x2 ∈ [0, 1]` is enforced (CSS cubic-bezier spec);
 * `y1, y2` are unconstrained — overshoot (`y > 1`) and undershoot (`y < 0`)
 * are allowed (spring-like curves). The Zod schema applies the API-side
 * soft limits (`y ∈ [-2, 2]`); this module covers the pure-math + clamp
 * helpers the editor and codec share.
 *
 * Spec: .claude/docs/planning/tools/motion.md §3.2.2, §3.3, §11.1.
 */

import type { BezierCurve } from "./types";

/** Clamp an x-handle into the CSS-legal `[0, 1]` range. */
export function clampX(x: number): number {
  if (!Number.isFinite(x)) return 0;
  if (x < 0) return 0;
  if (x > 1) return 1;
  return x;
}

/**
 * Sanitize a bezier curve — clamp x-handles into `[0, 1]`, drop NaN /
 * Infinity, leave y-handles alone (overshoot is legal). Used by the compile
 * pipeline as a defensive measure even though the schema upstream catches
 * the same cases.
 */
export function sanitizeBezier(curve: BezierCurve): BezierCurve {
  return {
    x1: clampX(curve.x1),
    y1: Number.isFinite(curve.y1) ? curve.y1 : 0,
    x2: clampX(curve.x2),
    y2: Number.isFinite(curve.y2) ? curve.y2 : 1,
  };
}

/** Two curves are equal iff all four handles match exactly. */
export function bezierEquals(a: BezierCurve, b: BezierCurve): boolean {
  return a.x1 === b.x1 && a.y1 === b.y1 && a.x2 === b.x2 && a.y2 === b.y2;
}

/**
 * Sample y at parameter `t ∈ [0, 1]` on a cubic-bezier curve with endpoints
 * `(0, 0)` and `(1, 1)`. Used by the editor's ball preview to plot motion
 * progression; included in the engine so tests can verify monotonicity
 * (or its absence — overshoot is legal).
 *
 * Standard de Casteljau cubic-bezier polynomial; not a Newton solve.
 */
export function sampleY(curve: BezierCurve, t: number): number {
  if (!Number.isFinite(t)) return 0;
  const c = t < 0 ? 0 : t > 1 ? 1 : t;
  const u = 1 - c;
  // (1-t)^3 * 0 + 3 (1-t)^2 t * y1 + 3 (1-t) t^2 * y2 + t^3 * 1
  return 3 * u * u * c * curve.y1 + 3 * u * c * c * curve.y2 + c * c * c;
}
