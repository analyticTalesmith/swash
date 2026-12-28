/**
 * Spacing engine — step list + canonical step ordering.
 *
 * Spec: .claude/docs/planning/tools/spacing.md §3.2 (step count semantics).
 *
 * The 17-step canonical reference is the UDS spacing token stack:
 *
 *   step count 17 (default): 0 / 50 / 100 / 200 / 300 / 400 / 500 / 600 /
 *     700 / 800 / 900 / 1000 / 1100 / 1200 / 1300 / 1400 / 1600
 *   step count 11: drops {50, 700, 900, 1100, 1300} (spec §3.2 also lists
 *     1500 but 1500 isn't in the canonical 17-list; the drop is a no-op).
 *   step count 25: inserts {25, 75, 150, 250, 350, 450, 550, 650, 750}.
 *
 * The default UDS t-shirt alias map binds the 8 aliases (2xs..3xl) to the
 * Tailwind-default step ids; individual presets override (e.g., Apple HIG
 * binds md to step 300 = 1.5rem because its baseline is 0.5rem). Per-system
 * tables live in `presets.ts`.
 */

import type {
  CanonicalSpacingStepId,
  SpacingStepCount,
  SpacingStepId,
  TshirtAlias,
} from "../types";

/** All step ids appearing across step counts 11, 17, and 25. Low -> high. */
export const ALL_STEP_IDS: readonly SpacingStepId[] = [
  "0",
  "25",
  "50",
  "75",
  "100",
  "150",
  "200",
  "250",
  "300",
  "350",
  "400",
  "450",
  "500",
  "550",
  "600",
  "650",
  "700",
  "750",
  "800",
  "900",
  "1000",
  "1100",
  "1200",
  "1300",
  "1400",
  "1600",
] as const;

/** The 17 canonical step ids that every preset references. */
export const CANONICAL_STEP_IDS: readonly CanonicalSpacingStepId[] = [
  "0",
  "50",
  "100",
  "200",
  "300",
  "400",
  "500",
  "600",
  "700",
  "800",
  "900",
  "1000",
  "1100",
  "1200",
  "1300",
  "1400",
  "1600",
] as const;

/**
 * Step count 11 drops {50, 700, 900, 1100, 1300}. Result: 12 canonical
 * steps. Spec §3.2 also lists 1500 in the drop set, but the canonical
 * 17-list does not include 1500 — the drop is a no-op there.
 */
const STEP_IDS_11: readonly SpacingStepId[] = [
  "0",
  "100",
  "200",
  "300",
  "400",
  "500",
  "600",
  "800",
  "1000",
  "1200",
  "1400",
  "1600",
] as const;

/** Step count 17 = the canonical reference. */
const STEP_IDS_17: readonly SpacingStepId[] = CANONICAL_STEP_IDS;

/**
 * Step count 25 inserts 9 intermediates between canonical steps.
 *
 * Result is 26 step ids ordered low -> high: 0 / 25 / 50 / 75 / 100 / 150 /
 * 200 / 250 / 300 / 350 / 400 / 450 / 500 / 550 / 600 / 650 / 700 / 750 /
 * 800 / 900 / 1000 / 1100 / 1200 / 1300 / 1400 / 1600.
 *
 * Note: spec §3.2 labels this "step count 25" — the label is the universal
 * param value, not literal cardinality. The resolved list has 26 entries.
 */
const STEP_IDS_25: readonly SpacingStepId[] = ALL_STEP_IDS;

/** Resolve the active step list for a given step count. */
export function stepIdsForCount(
  count: SpacingStepCount,
): readonly SpacingStepId[] {
  if (count === 11) return STEP_IDS_11;
  if (count === 17) return STEP_IDS_17;
  return STEP_IDS_25;
}

/**
 * Default Tailwind-default t-shirt alias -> canonical step id binding. Each
 * preset overrides as needed (Apple HIG bumps md/lg/xl etc.); see
 * `presets.ts` for per-system tables.
 *
 * Spec §5.1 default column.
 */
export const DEFAULT_TSHIRT_MAP: Record<TshirtAlias, CanonicalSpacingStepId> = {
  "2xs": "50",
  xs: "100",
  sm: "200",
  md: "400",
  lg: "600",
  xl: "800",
  "2xl": "1000",
  "3xl": "1200",
};

/**
 * Canonical step ordering for index-based math (linear / geometric curves).
 * Step id -> ordinal position in the canonical 17-step ladder.
 */
export const STEP_ORDER: Record<CanonicalSpacingStepId, number> = {
  "0": 0,
  "50": 1,
  "100": 2,
  "200": 3,
  "300": 4,
  "400": 5,
  "500": 6,
  "600": 7,
  "700": 8,
  "800": 9,
  "900": 10,
  "1000": 11,
  "1100": 12,
  "1200": 13,
  "1300": 14,
  "1400": 15,
  "1600": 16,
};
