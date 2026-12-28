/**
 * Corner-style dispatcher — shared types.
 *
 * Generators return a `CornerStyleDecls` describing the CSS declarations
 * the compile pass should emit for a single step / role. Today the dispatcher
 * only needs the per-step `border-radius` value; continuous mode adds a
 * top-level `cornerShape` block that compile.ts emits once per snapshot
 * (per spec §9.2.1, `--{prefix}-sem-corner-squircle-factor: 2.5`).
 *
 * Spec: .claude/docs/planning/tools/radius.md §3.5, §9.2.1, §10.2.
 */

/**
 * Output of a per-step corner-style generator.
 *
 *  - `borderRadius` — the string the `--{prefix}-ref-radius-<step>` CSS
 *    variable receives (e.g. "16px", "8px 24px 8px 24px", "30% 70% ...").
 */
export interface CornerStyleDecls {
  borderRadius: string;
}

/**
 * Squircle factor metadata emitted once per snapshot when cornerStyle is
 * `continuous`. compile.ts reads this from the universal params; the
 * `continuous` generator does not return it per-step — the per-step output
 * is just the radius value.
 */
export interface CornerShapeBlock {
  factor: number;
  /** e.g. "corner-shape: superellipse(2.5)" — without the trailing `;`. */
  cssDeclaration: string;
  /** Webkit-prefixed twin per §10.2 / §3.5.1. */
  webkitCssDeclaration: string;
}
