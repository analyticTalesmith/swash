/**
 * Duration scale helpers — bare token-name production for the canonical
 * 6-step scale, plus a `formatMs` helper. The scale is fixed: `instant`,
 * `quick`, `moderate`, `slow`, `deliberate`, `patient`. Not authored count.
 *
 * Spec: .claude/docs/planning/tools/motion.md §3.1.
 */

import type { DurationStepId, RefDurationToken } from "../types";

/** Ordered duration step ids (canonical order). */
export const DURATION_STEPS: readonly DurationStepId[] = [
  "instant",
  "quick",
  "moderate",
  "slow",
  "deliberate",
  "patient",
] as const;

/** Map a step id → its bare reference token name. */
export function refDurationToken(step: DurationStepId): RefDurationToken {
  return `ref-duration-${step}` as RefDurationToken;
}

/**
 * Format a millisecond integer as a CSS `<time>` value with `ms` units.
 * Negative or non-finite inputs are coerced to "0ms" — the snapshot schema
 * rejects them upstream, but the compiler is total.
 */
export function formatMs(ms: number): string {
  if (!Number.isFinite(ms) || ms < 0) return "0ms";
  return `${Math.round(ms)}ms`;
}
