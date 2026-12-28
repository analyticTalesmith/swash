/**
 * Expressive easing track — up to four reference tokens, gated by the
 * `enabled` flag and per-curve nullability.
 *
 * When `enabled = false`, NO `ref-ease-expressive-*` tokens are emitted and
 * the `sem-ease-expressive` semantic alias gracefully falls back to
 * `ref-ease-standard` (handled by the compiler, not here).
 *
 * Spec: .claude/docs/planning/tools/motion.md §3.2.2.
 */

import { sanitizeBezier } from "../bezier";
import { formatBezier } from "../shared/token-emit";
import type { ExpressiveTrack } from "../types";

/**
 * Emit the (up to) four expressive `ref-ease-expressive-*` tokens. Returns
 * an empty map when the track is disabled OR no curves are populated.
 *
 * Per-curve nullability: each of standard / entrance / exit / overshoot may
 * be null, in which case that token is omitted. Most presets populate
 * standard + entrance + exit but leave overshoot null.
 */
export function emitExpressiveRefs(
  track: ExpressiveTrack,
): Record<string, string> {
  if (!track.enabled) return {};
  const out: Record<string, string> = {};
  if (track.standard !== null) {
    out["ref-ease-expressive-standard"] = formatBezier(
      sanitizeBezier(track.standard),
    );
  }
  if (track.entrance !== null) {
    out["ref-ease-expressive-entrance"] = formatBezier(
      sanitizeBezier(track.entrance),
    );
  }
  if (track.exit !== null) {
    out["ref-ease-expressive-exit"] = formatBezier(sanitizeBezier(track.exit));
  }
  if (track.overshoot !== null) {
    out["ref-ease-expressive-overshoot"] = formatBezier(
      sanitizeBezier(track.overshoot),
    );
  }
  return out;
}
