/**
 * Aesthetic modifier — jitter.
 *
 * Deterministic per-corner perturbation driven by the snapshot's
 * `universal.irregularitySeed` and `universal.jitter` intensity. Produces
 * a hand-drawn / wabi-sabi feel by nudging each corner away from the
 * symmetric base value. The slider knob is `universal.jitter ∈ [0, 1]`;
 * the seed comes from `universal.irregularitySeed` so the same seed +
 * same input + same intensity reproduce identical output across runs
 * (spec §3.2 + §3.5.2 determinism contract).
 *
 * Algorithm — bounded asymmetry contract:
 *
 *  1. Mix `irregularitySeed` with a per-step + per-modifier hash so jitter
 *     and organic draw distinct sequences at the same seed (FNV-1a 32-bit;
 *     same mix function shape as `corner-style/organic.ts`). Adding a
 *     `MODIFIER_TAG` salt keeps jitter's RNG sequence independent of
 *     organic's so the §3.5.2 stability contract holds — organic-1 output
 *     is unchanged.
 *  2. mulberry32 draws four floats in [0, 1) — one per corner (TL, TR, BR,
 *     BL). Same PRNG as `organic.ts` to avoid pulling in a new dependency.
 *  3. Each draw maps onto a signed delta:
 *       delta_i = px * intensity * MAX_FRACTION * (2 * r_i - 1)
 *     so at `intensity = 1.0` each corner can move at most ±50% of the
 *     base px value — large enough to read as "hand-drawn," small enough
 *     to preserve the scale character (a 12px step never becomes 24px).
 *  4. Final corner value is rounded to integer px and clamped to >= 0 so
 *     the scale stays sortable and renders correctly.
 *
 * Pill / 0px steps are exempt:
 *
 *  - `px >= PILL_THRESHOLD_PX` (9999) stays uniform — jittering a pill is
 *    visually nonsensical and would overflow the shorthand.
 *  - `px === 0` stays uniform — no jitter applies because the base value
 *    is zero (no character to perturb).
 *
 * Organic step values pass through verbatim — they already carry their
 * own deterministic per-corner asymmetry via the organic generator.
 *
 * Spec: .claude/docs/planning/tools/radius.md §3.2 (jitter param), §3.4.1
 * (cottagecore preset using jitter=0.15), §14 F6 (determinism + bounded
 * asymmetry contract).
 */

import { createPRNG } from "../../prng";
import type { RadiusStepId, RadiusStepValue } from "../types";

/**
 * Maximum fraction of the base px value a single corner can move at
 * `intensity = 1.0`. Picked at 0.5 so the perturbed scale stays
 * recognizably the same scale (each corner within ±50% of base); see
 * `assertBoundedAsymmetry` in the test file for the formal check.
 *
 * Tuning rationale: 0.3 (the spec's "subtle hand-drawn") feels right at
 * intensity 0.6; 1.0 (chaotic) at MAX_FRACTION 0.5 lands a `12px` step on
 * `6..18px` corners — visually irregular without losing the step's
 * identity. A larger fraction (e.g. 0.8) would cross into the next step's
 * size and break ordering between adjacent steps; smaller (0.2) would be
 * imperceptible at intensity 1.0.
 */
export const JITTER_MAX_FRACTION = 0.5;

/** Pill stays uniform — jittering a pill is meaningless. */
const PILL_THRESHOLD_PX = 9999;

/**
 * Salt that keeps jitter's RNG sequence independent of organic's. Distinct
 * tag => distinct mulberry32 state at the same seed + step, so applying
 * jitter doesn't perturb the organic generator's sequence and vice versa.
 *
 * Spec §3.5.2 stability contract — organic-1 output must remain
 * byte-equivalent regardless of which modifiers are active.
 */
const MODIFIER_TAG_JITTER = "jitter";

/**
 * Apply per-corner jitter to a step value. Returns the input unchanged
 * when `intensity <= 0` (no perturbation) so the cold-start path stays
 * byte-equivalent to no-jitter output.
 *
 * Determinism: same `(value, intensity, seed, stepId)` returns identical
 * RadiusStepValue across calls. Test in
 * `__tests__/aesthetics-jitter.test.ts`.
 */
export function applyJitter(
  value: RadiusStepValue,
  intensity: number,
  irregularitySeed: number,
  stepId: RadiusStepId,
): RadiusStepValue {
  // No-op fast path. Keeps presets with jitter=0 byte-equivalent to
  // pre-F6 output.
  if (!(intensity > 0)) return value;

  // Organic shorthand carries its own irregularity — leave it untouched.
  if (value.kind === "organic") return value;

  // Pill / zero — no perturbation.
  if (value.kind === "uniform") {
    if (value.px >= PILL_THRESHOLD_PX) return value;
    if (value.px <= 0) return value;
  }

  const mixed = mixSeed(irregularitySeed, stepId, MODIFIER_TAG_JITTER);
  const rng = createPRNG(mixed);
  // Draw four floats in [0, 1) — one per corner (TL, TR, BR, BL).
  const r0 = rng();
  const r1 = rng();
  const r2 = rng();
  const r3 = rng();

  if (value.kind === "uniform") {
    const px = value.px;
    return {
      kind: "asymmetric",
      corners: [
        perturb(px, r0, intensity),
        perturb(px, r1, intensity),
        perturb(px, r2, intensity),
        perturb(px, r3, intensity),
      ],
    };
  }

  if (value.kind === "asymmetric") {
    const [tl, tr, br, bl] = value.corners;
    return {
      kind: "asymmetric",
      corners: [
        perturb(tl, r0, intensity),
        perturb(tr, r1, intensity),
        perturb(br, r2, intensity),
        perturb(bl, r3, intensity),
      ],
    };
  }

  // asymmetric8 — perturb the four primary corners; mirror the elliptical
  // half so the shape stays symmetric across the / divider (over-perturbing
  // the secondary corners would amplify the asymmetry past the bound).
  const [a, b, c, d, e, f, g, h] = value.corners;
  return {
    kind: "asymmetric8",
    corners: [
      perturb(a, r0, intensity),
      perturb(b, r1, intensity),
      perturb(c, r2, intensity),
      perturb(d, r3, intensity),
      perturb(e, r0, intensity),
      perturb(f, r1, intensity),
      perturb(g, r2, intensity),
      perturb(h, r3, intensity),
    ],
  };
}

/**
 * Single-corner perturbation: returns `Math.max(0, round(px + delta))`
 * with `delta = px * intensity * MAX_FRACTION * (2r - 1)`.
 */
function perturb(px: number, r: number, intensity: number): number {
  // Center the random draw around zero so delta is signed.
  const signed = 2 * r - 1;
  const delta = px * intensity * JITTER_MAX_FRACTION * signed;
  const out = Math.round(px + delta);
  return out < 0 ? 0 : out;
}

/**
 * Stable per-step hash mixed with the irregularity seed and a modifier
 * tag. FNV-1a 32-bit over the (stepId || tag) ASCII bytes -> XOR'd into
 * the seed. Same shape as `corner-style/organic.ts:mixSeed` so reading
 * the two modules side-by-side is symmetric; the modifier tag salt keeps
 * the RNG sequences independent.
 */
function mixSeed(
  seed: number,
  stepId: RadiusStepId,
  modifierTag: string,
): number {
  const input = `${stepId}|${modifierTag}`;
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return ((seed >>> 0) ^ h) >>> 0;
}
