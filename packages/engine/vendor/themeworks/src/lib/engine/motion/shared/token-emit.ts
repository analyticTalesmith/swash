/**
 * Token-emit helpers — convert bezier curves to `cubic-bezier(…)` CSS strings
 * and build `var(--<prefix>-<name>)` references for the semantic tier.
 *
 * The reference tier carries literal CSS values; the semantic tier carries
 * `var(...)` references back into the reference tier — emitting those at
 * compile time means the consumer's stylesheet doesn't have to know which
 * tier owns which token.
 *
 * Spec: .claude/docs/planning/tools/motion.md §9.2 (response shape).
 */

import type { BezierCurve } from "../types";

/** Format a bezier curve as a CSS `cubic-bezier(...)` value. */
export function formatBezier(curve: BezierCurve): string {
  const { x1, y1, x2, y2 } = curve;
  return `cubic-bezier(${trim(x1)}, ${trim(y1)}, ${trim(x2)}, ${trim(y2)})`;
}

/**
 * Build a `var(--<prefix>-<tokenName>)` reference. `tokenName` is bare (no
 * leading `--`, no project prefix); the prefix is supplied at compile time.
 */
export function varRef(prefix: string, tokenName: string): string {
  return `var(--${prefix}-${tokenName})`;
}

/**
 * Trim a number for emission. Integers stay integers; floats keep their
 * authored precision but drop trailing zeros and `.0` suffixes. Avoids
 * `0.20000000000000007` showing up in compiled output.
 */
function trim(n: number): string {
  if (!Number.isFinite(n)) return "0";
  if (Number.isInteger(n)) return String(n);
  // Up to 4 sig-figs after the decimal — bezier handles rarely need more.
  return parseFloat(n.toFixed(4)).toString();
}
