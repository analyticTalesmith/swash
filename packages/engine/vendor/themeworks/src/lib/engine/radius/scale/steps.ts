/**
 * Radius engine — step list + step -> t-shirt alias canonical mapping.
 *
 * Spec: .claude/docs/planning/tools/radius.md §3.2 (step count semantics).
 *
 * The step list is the canonical UDS reference (per
 * `03-09-00-border-radius-00-token-stack.md`):
 *
 *   step count 7 (default): 0 / 100 / 200 / 300 / 400 / 500 / pill
 *   step count 5: drop 100 + 500 -> 0 / 200 / 300 / 400 / pill
 *   step count 9: insert 50 / 250 / 350 / 450 between canonical steps
 *
 * Step count 5 is the "UDS-trimmed" path. Step count 9 inserts interpolation
 * targets between the canonical seven; the values at those steps are filled
 * by the active curve in `scale/curve.ts`.
 */

import type {
  CanonicalStepId,
  RadiusStepCount,
  RadiusStepId,
  TshirtAlias,
} from "../types";

/** All step ids appearing in any step count. Ordered low -> high. */
export const ALL_STEP_IDS: readonly RadiusStepId[] = [
  "0",
  "50",
  "100",
  "200",
  "250",
  "300",
  "350",
  "400",
  "450",
  "500",
  "pill",
] as const;

/** The 7 canonical step ids that every preset defines. */
export const CANONICAL_STEP_IDS: readonly CanonicalStepId[] = [
  "0",
  "100",
  "200",
  "300",
  "400",
  "500",
  "pill",
] as const;

/** Step count 5 trims 100 and 500. */
const STEP_IDS_5: readonly RadiusStepId[] = [
  "0",
  "200",
  "300",
  "400",
  "pill",
] as const;

/** Step count 7 = the canonical reference. */
const STEP_IDS_7: readonly RadiusStepId[] = CANONICAL_STEP_IDS;

/**
 * Step count 9 inserts the 4 intermediates between canonical steps.
 * Result is 11 step ids ordered low -> high: 0 / 50 / 100 / 200 / 250 / 300
 * / 350 / 400 / 450 / 500 / pill.
 *
 * Note: spec §3.2 universal-params table calls this "step count 9" — the
 * label is the universal-param value, not a literal cardinality. The
 * resolved step list at count 9 has 11 entries; the spec wording is sparse
 * here and we follow the explicit insertion list.
 */
const STEP_IDS_9: readonly RadiusStepId[] = [
  "0",
  "50",
  "100",
  "200",
  "250",
  "300",
  "350",
  "400",
  "450",
  "500",
  "pill",
] as const;

/** Resolve the active step list for a given step count. */
export function stepIdsForCount(
  count: RadiusStepCount,
): readonly RadiusStepId[] {
  if (count === 5) return STEP_IDS_5;
  if (count === 7) return STEP_IDS_7;
  return STEP_IDS_9;
}

/**
 * Default UDS t-shirt alias -> step id mapping. Individual presets may
 * override (e.g., Carbon collapses md/lg/xl into a single step).
 *
 * Spec §9.2.2 + role-registry §5.10. Note: `xs` is part of the canonical
 * t-shirt set per role-registry §5.10 + spec §9.2.4 Tailwind export, even
 * though spec §9.2.2 omits it. The default UDS map leaves `xs` unmapped
 * since the UDS scale starts at step 100 (4px) which is `sm`; specific
 * presets may bind `xs` to their smallest non-zero step.
 *
 * `organic` is intentionally absent — it's emitted only when the corner
 * style is `organic` (handled in F6).
 */
export const DEFAULT_TSHIRT_MAP: Partial<Record<TshirtAlias, CanonicalStepId>> =
  {
    none: "0",
    sm: "100",
    md: "200",
    lg: "400",
    xl: "500",
    interactive: "200",
    pill: "pill",
  };
