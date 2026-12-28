/**
 * Aesthetic modifier — irregularity.
 *
 * "Lawful organic-blob variation" per F6 spec §14. Distinct from `jitter`
 * (which is raw per-corner perturbation driven by a 0..1 intensity knob):
 * irregularity is the smoother, lower-amplitude, correlated baseline
 * variation that gives uniform inputs a hand-drawn / wabi-sabi feel
 * without crossing into the chaos band that jitter can reach at high
 * intensity.
 *
 * **Why a separate module:** spec §1.2 module inventory carves out
 * `irregularity.ts` alongside `jitter.ts` — they're sibling concepts.
 * Jitter is loud and intensity-controlled; irregularity is quiet and
 * implicit. The spec module note: "Hand-drawn / wabi-sabi feel — small
 * lawful asymmetry on uniform inputs." Both modules read from the same
 * `universal.irregularitySeed` so a single reroll changes both.
 *
 * **Formula (chosen for F6 — spec was vague here; documented for review):**
 *
 *  1. Per-step pair `(a, b)` drawn from mulberry32, mapped to a fraction
 *     in [-IRREGULARITY_AMPLITUDE, +IRREGULARITY_AMPLITUDE] of the base
 *     value. `IRREGULARITY_AMPLITUDE = 0.1` => max ±10% perturbation,
 *     well under jitter's 50% ceiling. This is the "small" + "lawful"
 *     promise.
 *  2. Opposite corners share the same perturbation (TL = BR, TR = BL).
 *     Mirrored pairs produce a coherent organic-feeling shape — same
 *     authoring instinct as `organic.ts` which mirrors opposite-X corners
 *     for balance. This is the "correlated" + "lawful" promise.
 *  3. Pill / 0px / organic shorthand step values are exempt — same
 *     guards as `jitter.ts` so the two modifiers behave consistently at
 *     edge cases.
 *
 * Spec callouts that pinned the formula:
 *
 *  - §3.4.1 "cottagecore" preset uses uniform + low jitter; irregularity
 *    is implicit (no separate slider in §3.2 universal-params table).
 *    Treat irregularity as a non-knobbed baseline transform.
 *  - §3.5.2 stability contract: the modifier MUST NOT change organic-1/2/3
 *    output. Using a distinct `MODIFIER_TAG_IRREGULARITY` salt in the seed
 *    mix keeps irregularity's RNG sequence independent of organic's.
 *  - F6 prompt: "lawful organic-blob variation." Lawful = bounded +
 *    correlated. We honor both via the amplitude cap and the
 *    opposite-corner mirroring.
 *
 * Compile pipeline note:
 *
 *  The current `RadiusUniversalParams` shape exposes no irregularity
 *  intensity knob (only `jitter`), so `compile.ts` does NOT invoke
 *  `applyIrregularity` automatically. The module is exported for tests,
 *  authoring tools, and future spec evolutions that surface an
 *  irregularity intensity slider per §16 deferred questions.
 *
 * Spec: .claude/docs/planning/tools/radius.md §1.2 (module inventory),
 * §3.2 (universal params), §3.4.1 (cottagecore preset), §3.5.2 (organic
 * stability contract), §14 F6 (this slice).
 */

import { createPRNG } from "../../prng";
import type { RadiusStepId, RadiusStepValue } from "../types";

/**
 * Maximum fraction of the base value irregularity can perturb a corner.
 * Picked at 0.10 so irregularity always stays well under jitter's 0.5
 * ceiling — a 12px step lands on 11..13px corners, recognizably the same
 * step. This is the "small" in "small lawful asymmetry."
 */
export const IRREGULARITY_AMPLITUDE = 0.1;

/** Pill stays uniform — same exemption as jitter. */
const PILL_THRESHOLD_PX = 9999;

/**
 * Salt distinct from `MODIFIER_TAG_JITTER` and from organic.ts's hash so
 * irregularity, jitter, and organic each draw from independent RNG
 * sequences at the same (seed, stepId). Spec §3.5.2 stability: layering
 * irregularity onto a step MUST NOT change organic-1/2/3 emission.
 */
const MODIFIER_TAG_IRREGULARITY = "irregularity";

/**
 * Apply lawful irregularity to a single step value. Deterministic on
 * `(value, seed, stepId)`. Opposite-corner mirroring keeps the shape
 * coherent (TL=BR, TR=BL).
 *
 * Returns the input verbatim when:
 *  - kind === 'organic'        (already irregular by construction)
 *  - kind === 'uniform' && px >= 9999 (pill)
 *  - kind === 'uniform' && px <= 0    (zero — no character to perturb)
 *
 * Otherwise returns an asymmetric value with bounded mirrored
 * perturbation.
 */
export function applyIrregularity(
  value: RadiusStepValue,
  irregularitySeed: number,
  stepId: RadiusStepId,
): RadiusStepValue {
  if (value.kind === "organic") return value;
  if (value.kind === "uniform") {
    if (value.px >= PILL_THRESHOLD_PX) return value;
    if (value.px <= 0) return value;
  }

  const mixed = mixSeed(irregularitySeed, stepId, MODIFIER_TAG_IRREGULARITY);
  const rng = createPRNG(mixed);
  // Two draws — one per mirrored-pair axis.
  const rA = rng();
  const rB = rng();

  if (value.kind === "uniform") {
    const px = value.px;
    const dA = lawfulDelta(px, rA);
    const dB = lawfulDelta(px, rB);
    // TL = BR (rA pair), TR = BL (rB pair).
    return {
      kind: "asymmetric",
      corners: [
        clampPx(px + dA),
        clampPx(px + dB),
        clampPx(px + dA),
        clampPx(px + dB),
      ],
    };
  }

  if (value.kind === "asymmetric") {
    const [tl, tr, br, bl] = value.corners;
    // Average opposite corners then perturb both to the same value — keeps
    // the mirrored "lawful" contract even when input already varies.
    const xA = (tl + br) / 2;
    const xB = (tr + bl) / 2;
    const dA = lawfulDelta(xA, rA);
    const dB = lawfulDelta(xB, rB);
    return {
      kind: "asymmetric",
      corners: [
        clampPx(xA + dA),
        clampPx(xB + dB),
        clampPx(xA + dA),
        clampPx(xB + dB),
      ],
    };
  }

  // asymmetric8 — apply the same mirrored perturbation pair across both
  // axes so the elliptical / second half stays coherent.
  const [a, b, c, d, e, f, g, h] = value.corners;
  const xA = (a + c) / 2;
  const xB = (b + d) / 2;
  const yA = (e + g) / 2;
  const yB = (f + h) / 2;
  const dA = lawfulDelta(xA, rA);
  const dB = lawfulDelta(xB, rB);
  // Re-seed for the elliptical half so y-axis draws are distinct from x.
  const yRng = createPRNG(mixed ^ 0x9e3779b9);
  const dYA = lawfulDelta(yA, yRng());
  const dYB = lawfulDelta(yB, yRng());
  return {
    kind: "asymmetric8",
    corners: [
      clampPx(xA + dA),
      clampPx(xB + dB),
      clampPx(xA + dA),
      clampPx(xB + dB),
      clampPx(yA + dYA),
      clampPx(yB + dYB),
      clampPx(yA + dYA),
      clampPx(yB + dYB),
    ],
  };
}

/**
 * Signed delta in [-AMPLITUDE * px, +AMPLITUDE * px]. Centered on zero
 * so adjacent steps don't all drift the same direction.
 */
function lawfulDelta(px: number, r: number): number {
  const signed = 2 * r - 1;
  return px * IRREGULARITY_AMPLITUDE * signed;
}

function clampPx(n: number): number {
  const r = Math.round(n);
  return r < 0 ? 0 : r;
}

/**
 * Same seed-mix shape as `jitter.ts` and `organic.ts` so each modifier
 * draws from an independent RNG sequence at the same `(seed, stepId)`.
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
