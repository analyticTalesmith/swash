/**
 * solveAnchorPin — adjusts the L curve so it passes through (anchorStop, anchorL)
 * exactly, RESCALING each half of the curve so stops stay smoothly distributed
 * through their (possibly compressed) range.
 *
 * The previous algorithm walked outward from the anchor and clamped any node
 * that violated monotonicity. That flattened one entire half of the ramp
 * whenever the anchor moved beyond the original anchor-stop's L (every
 * dark-input case visibly broke). The rescale algorithm preserves the
 * curve's relative shape on each side: lighter stops compress/expand
 * smoothly between Lmax and the anchor; darker stops between the anchor
 * and Lmin. Endpoints stay locked unless the anchor demands ±0.05 flex
 * within the tolerance band.
 *
 * Spec: .claude/docs/planning/tools/ramp.md §4 + §5.
 */

import { CANONICAL_STOPS, type CurveNodes, type RampStop } from "./types";

const ENDPOINT_FLEX_TOLERANCE = 0.05;

export interface AnchorPinResult {
  /** The 11-node L curve, post-pinning + rescaling. */
  nodes: CurveNodes;
  /** How much stop 50 (Lmax) moved up to honor the anchor. 0 if unmoved. */
  lmaxNudge: number;
  /** How much stop 950 (Lmin) moved down to honor the anchor. 0 if unmoved. */
  lminNudge: number;
  /**
   * Sum of absolute Y-value displacement across all interior nodes
   * (stops 100..900) caused by the anchor pin. Surfaced so the UI can
   * warn even when both endpoints stayed put but the curve interior
   * was significantly reshaped.
   */
  interiorReshape: number;
  /**
   * True iff honoring the pin would have required endpoint flex beyond
   * ENDPOINT_FLEX_TOLERANCE. The endpoint is held at the boundary and
   * the anchor's L is clamped to whatever monotonicity allows.
   */
  pinClamped: boolean;
}

export function solveAnchorPin(
  curve: CurveNodes,
  anchorStop: RampStop,
  anchorL: number,
): AnchorPinResult {
  const idx = CANONICAL_STOPS.indexOf(anchorStop);
  if (idx < 0) {
    throw new Error(`Invalid anchor stop: ${anchorStop}`);
  }

  const N = curve.length;
  const origLmax = curve[0];
  const origLmin = curve[N - 1];
  const origAnchor = curve[idx];

  // Tolerance ceiling/floor applied to the RAW user input (before unit
  // clamp), so a pin like L=1.05 surfaces as out-of-tolerance instead of
  // being silently masked by the [0,1] clamp.
  const lmaxCeiling = origLmax + ENDPOINT_FLEX_TOLERANCE;
  const lminFloor = origLmin - ENDPOINT_FLEX_TOLERANCE;

  let pinClamped = false;
  let realizedL = anchorL;
  if (idx === 0 || idx === N - 1) {
    // Pinning the endpoint itself bypasses tolerance — the user is
    // explicitly setting Lmax/Lmin.
    realizedL = anchorL;
  } else {
    if (anchorL > lmaxCeiling) {
      realizedL = lmaxCeiling;
      pinClamped = true;
    } else if (anchorL < lminFloor) {
      realizedL = lminFloor;
      pinClamped = true;
    }
  }
  realizedL = Math.max(0, Math.min(1, realizedL));

  // Effective endpoints — flex within tolerance to accommodate the anchor
  // when it sits outside the curve's original range.
  const effectiveLmax = idx === 0 ? realizedL : Math.max(origLmax, realizedL);
  const effectiveLmin =
    idx === N - 1 ? realizedL : Math.min(origLmin, realizedL);

  const out: number[] = [...curve];
  out[idx] = realizedL;

  // ─── Rescale the LEFT half (nodes 0..idx) ─────────────────────
  // Map the original L range [origAnchor, origLmax] onto the new
  // range [realizedL, effectiveLmax], preserving each interior
  // node's relative position in the original distribution.
  if (idx > 0) {
    out[0] = effectiveLmax;
    if (idx > 1) {
      const oldSpan = origLmax - origAnchor;
      const newSpan = effectiveLmax - realizedL;
      if (oldSpan > 1e-9) {
        for (let i = 1; i < idx; i++) {
          // t = how far down from Lmax this node sat originally, [0, 1].
          const t = (origLmax - curve[i]) / oldSpan;
          out[i] = effectiveLmax - t * newSpan;
        }
      } else {
        // Original anchor sat AT Lmax — fall back to linear interpolation.
        for (let i = 1; i < idx; i++) {
          out[i] = effectiveLmax - (i / idx) * (effectiveLmax - realizedL);
        }
      }
    }
  }

  // ─── Rescale the RIGHT half (nodes idx..N-1) ──────────────────
  // Map the original L range [origLmin, origAnchor] onto the new
  // range [effectiveLmin, realizedL], preserving each interior
  // node's relative position.
  if (idx < N - 1) {
    out[N - 1] = effectiveLmin;
    if (idx < N - 2) {
      const oldSpan = origAnchor - origLmin;
      const newSpan = realizedL - effectiveLmin;
      if (oldSpan > 1e-9) {
        for (let i = idx + 1; i < N - 1; i++) {
          // t = how far down from origAnchor this node sat originally, [0, 1].
          const t = (origAnchor - curve[i]) / oldSpan;
          out[i] = realizedL - t * newSpan;
        }
      } else {
        for (let i = idx + 1; i < N - 1; i++) {
          out[i] =
            realizedL -
            ((i - idx) / (N - 1 - idx)) * (realizedL - effectiveLmin);
        }
      }
    }
  }

  const lmaxNudge = Math.max(0, effectiveLmax - origLmax);
  const lminNudge = Math.max(0, origLmin - effectiveLmin);

  let interiorReshape = 0;
  for (let i = 1; i < N - 1; i++) {
    interiorReshape += Math.abs(out[i] - curve[i]);
  }

  return {
    nodes: out as unknown as CurveNodes,
    lmaxNudge,
    lminNudge,
    interiorReshape,
    pinClamped,
  };
}
