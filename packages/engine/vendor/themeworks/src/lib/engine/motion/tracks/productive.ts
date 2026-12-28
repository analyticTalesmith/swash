/**
 * Productive easing track — three reference tokens, always emitted.
 *
 * `standard` / `entrance` / `exit` mirror the UDS reference defaults at
 * `03-11-00-animation-00.md` §11.3. The compiler always emits all three;
 * no toggle. Curves come from the active snapshot's productive track.
 *
 * Spec: .claude/docs/planning/tools/motion.md §3.2.1.
 */

import { sanitizeBezier } from "../bezier";
import { formatBezier } from "../shared/token-emit";
import type { ProductiveTrack } from "../types";

/** Emit the three productive `ref-ease-*` tokens. */
export function emitProductiveRefs(
  track: ProductiveTrack,
): Record<string, string> {
  return {
    "ref-ease-standard": formatBezier(sanitizeBezier(track.standard)),
    "ref-ease-entrance": formatBezier(sanitizeBezier(track.entrance)),
    "ref-ease-exit": formatBezier(sanitizeBezier(track.exit)),
  };
}
