/**
 * Radius engine — multi-level nesting walker.
 *
 * Given an ordered list of nesting levels (parent, child, grandchild, ...),
 * resolves each level's actual radius by walking the triad math top-down:
 *
 *   level[0].outer = seed
 *   level[i].outer = level[i-1].inner   (i >= 1)
 *   level[i].inner = max(0, level[i].outer - level[i].inset)
 *
 * Powers the F10 InfluenceSimulator "Add another level" path — designers
 * stack up to 4 levels deep (cards-inside-dialogs-inside-modals).
 *
 * Spec: .claude/docs/planning/tools/radius.md §5.4 (multi-level walker),
 * §14 F7.
 *
 * Invariants:
 *  - Pure (no side effects). Deterministic.
 *  - The walker preserves input order; level 0 is outermost.
 *  - Each resolved level carries its zone (within / boundary / free) so
 *    the UI can badge each row independently.
 *  - Inner clamps at 0 (per `computeInnerPx`); subsequent levels inherit
 *    the clamped value as their outer, so a deep-nested "free" zone
 *    cascades to subsequent levels.
 */

import { classifyZone, type InfluenceZone } from "./zone";
import { computeInnerPx } from "./triad";

/**
 * Input shape for a single nesting level. Level 0 also carries the seed
 * `outerPx` — the walker uses level 0's `outerPx` as the starting radius
 * for the chain.
 */
export interface NestingLevel {
  /**
   * For level 0: the seed outer radius (e.g., the parent rectangle's
   * radius). For levels 1+: ignored — the walker derives the outer from
   * the prior level's inner.
   */
  outerPx?: number;
  /** Inset (gap) at this level in px. */
  insetPx: number;
}

/**
 * Output shape per level after the walker resolves the chain.
 */
export interface ResolvedLevel {
  /** Index in the input array (0 = outermost). */
  index: number;
  /** The outer radius at this level in px. */
  outerPx: number;
  /** The inset (gap) at this level in px. */
  insetPx: number;
  /** The inner (content) radius at this level in px. */
  innerPx: number;
  /** The zone classification for this level's (outer, inset) pair. */
  zone: InfluenceZone;
}

/**
 * Walk a chain of nesting levels and resolve each level's radii + zone.
 *
 * Returns an empty array when `levels` is empty (zero-level base case).
 *
 * Throws TypeError when level 0 has no `outerPx` defined — the walker
 * needs a seed to start the chain.
 */
export function walkLevels(levels: readonly NestingLevel[]): ResolvedLevel[] {
  if (levels.length === 0) return [];

  const seed = levels[0].outerPx;
  if (typeof seed !== "number" || !Number.isFinite(seed)) {
    throw new TypeError(
      "walkLevels: level 0 must carry a finite `outerPx` seed (got " +
        String(seed) +
        ")",
    );
  }

  const out: ResolvedLevel[] = [];
  let outerPx = seed;
  for (let i = 0; i < levels.length; i++) {
    const { insetPx } = levels[i];
    const innerPx = computeInnerPx(outerPx, insetPx);
    out.push({
      index: i,
      outerPx,
      insetPx,
      innerPx,
      zone: classifyZone(outerPx, insetPx),
    });
    // Next level's outer = this level's inner (clamped at 0 by computeInnerPx).
    outerPx = innerPx;
  }
  return out;
}
