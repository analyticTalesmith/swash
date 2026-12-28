/**
 * computeAnchorStop — derives the canonical stop position from an OKLCH input.
 *
 * Formula: stop = 1000 × (1 − L), quantized to {50, 100, 200, …, 900, 950}.
 * The 50 and 950 stops are half-jumps at the ends; ties round toward the
 * darker (higher) stop (raw=75 → 100, raw=150 → 200, raw=925 → 950).
 *
 * Spec: .claude/docs/planning/tools/ramp.md §4.
 */

import type { OklchColor } from "../colorScience";
import type { RampStop } from "./types";

const LIGHT_BOUNDARY = 75; // halfway between stops 50 and 100
const DARK_BOUNDARY = 925; // halfway between stops 900 and 950

export function computeAnchorStop(oklch: OklchColor): RampStop {
  const L = Math.max(0, Math.min(1, oklch.l));
  // Round raw to integer to absorb floating-point artifacts
  // (e.g. 1 - 0.925 = 0.07499999... in IEEE 754).
  const raw = Math.round(1000 * (1 - L));

  if (raw < LIGHT_BOUNDARY) return 50;
  if (raw >= DARK_BOUNDARY) return 950;

  // JavaScript's Math.round breaks .5 ties toward +∞, which matches our
  // "ties round toward darker stop" rule for interior boundaries.
  return (Math.round(raw / 100) * 100) as RampStop;
}
