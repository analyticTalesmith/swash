/**
 * Reduced-motion policy resolver.
 *
 * Given a snapshot's `ReducedMotionConfig` plus the live duration map, build
 * the per-policy override delta. Compiler emits this under the response's
 * `reducedMotion.overrides` key; formatters wrap it in
 * `@media (prefers-reduced-motion: reduce)` blocks (F3).
 *
 * Policies (spec §5.1):
 *   - `zero`:               every duration → 0ms (instant unchanged).
 *   - `minimal` (default):  instant unchanged; everything else → 10ms.
 *   - `preserve-easings`:   every duration → 0ms (instant unchanged); easings
 *                           are preserved by policy semantics (no swap fires
 *                           because easings already pass through).
 *
 * Spec: .claude/docs/planning/tools/motion.md §5.3.
 */

import type {
  DurationMap,
  ReducedMotionConfig,
  ReducedMotionOverride,
} from "./types";
import {
  DURATION_STEPS,
  formatMs,
  refDurationToken,
} from "./shared/duration-scale";

/**
 * Build the reduced-motion override delta. The result is keyed by bare
 * reference token name (no `--` / no prefix). `instant` is never overridden
 * — it's already the no-motion identity (spec §5.3).
 */
export function resolveReducedMotion(
  config: ReducedMotionConfig,
  _durations: DurationMap,
): ReducedMotionOverride {
  const policy = config.policy;
  const overrides: Record<string, string> = {};

  if (policy === "minimal") {
    // `instant` stays at 0ms (no swap needed). Other steps → durationOverride.
    const override = formatMs(config.durationOverride);
    for (const step of DURATION_STEPS) {
      if (step === "instant") continue;
      overrides[refDurationToken(step)] = override;
    }
    return { policy, overrides };
  }

  if (policy === "zero" || policy === "preserve-easings") {
    // All durations → 0ms. `instant` is already 0ms — emit the swap anyway
    // so the @media block is internally consistent; consumers can dedupe.
    for (const step of DURATION_STEPS) {
      if (step === "instant") continue;
      overrides[refDurationToken(step)] = "0ms";
    }
    return { policy, overrides };
  }

  // Exhaustiveness guard — TypeScript proves this is unreachable.
  const _exhaustive: never = policy;
  void _exhaustive;
  return { policy, overrides: {} };
}
