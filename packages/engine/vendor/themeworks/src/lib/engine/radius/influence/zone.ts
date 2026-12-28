/**
 * Radius engine — influence zone classifier (UDS §9.4).
 *
 * Pure function. Given an outer radius + inset (gap), returns the zone the
 * (outer, inset) pair lands in per the UDS Radius Influence Model:
 *
 *   inner = outer - inset
 *
 *   outer - inset > 0  -> "within"   (concentric required)
 *   outer - inset = 0  -> "boundary" (squared corners)
 *   outer - inset < 0  -> "free"     (independent design decision)
 *
 * The classifier is the load-bearing piece for the InfluenceSimulator UI
 * (F10) — the zone badge updates live as sliders move. Compile-time
 * emission (compile.ts -> emitContainerTriadCss in triad.ts) does NOT use
 * the classifier; it emits the CSS literal `max(0px, calc(...))` and lets
 * the browser pick the right value.
 *
 * Spec: .claude/docs/planning/tools/radius.md §5.2 (three-zone badging),
 * §14 F7 (influence engine extract).
 * UDS reference: universal-design-system/03-09-00-border-radius-01-influence-model.md
 *
 * Invariants:
 *  - Pure (no side effects, no globals, no I/O). Deterministic.
 *  - Inputs are in px (per UDS §9.3 unit policy enforced upstream by
 *    `scale/unit-policy.ts`). Non-finite inputs throw TypeError.
 */

/**
 * The three influence zones per UDS §9.4. Names match the spec's
 * everyday-language badges (spec §15 risk-table row on designer language).
 */
export type InfluenceZone = "within" | "boundary" | "free";

/**
 * Classify an (outer, inset) pair into its influence zone.
 *
 * Throws TypeError on non-finite inputs (NaN / Infinity). Negative inputs
 * are accepted (a negative outer collapses to the "free" zone, mirroring
 * how Math.max(0, outer - inset) behaves at the emission layer).
 */
export function classifyZone(outerPx: number, insetPx: number): InfluenceZone {
  if (!Number.isFinite(outerPx)) {
    throw new TypeError(
      `classifyZone: outerPx must be finite (got ${String(outerPx)})`,
    );
  }
  if (!Number.isFinite(insetPx)) {
    throw new TypeError(
      `classifyZone: insetPx must be finite (got ${String(insetPx)})`,
    );
  }
  const delta = outerPx - insetPx;
  if (delta > 0) return "within";
  if (delta === 0) return "boundary";
  return "free";
}
