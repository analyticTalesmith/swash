/**
 * Radius engine — step-value renderer.
 *
 * Renders a `RadiusStepValue` as the string a CSS variable receives. Shared
 * between `compile.ts` (the top-level entry) and the per-style generators
 * in `corner-style/` so the corner-style modules can stay free of a circular
 * dependency on `compile.ts`.
 *
 * Spec: .claude/docs/planning/tools/radius.md §9.2.1 (reference tier
 * emission shape per corner style).
 */

import type { RadiusStepValue } from "../types";

/**
 * Render a RadiusStepValue as the string the CSS variable receives.
 *
 *  - uniform     -> "<n>px"
 *  - asymmetric  -> "TL TR BR BL" (px each, space separated)
 *  - asymmetric8 -> "TL TR BR BL / TLy TRy BRy BLy"
 *  - organic     -> the literal shorthand string
 *
 * Pill values >= 9999 stay as "9999px" so downstream consumers don't have
 * to special-case the pill kind.
 */
export function renderStepValue(value: RadiusStepValue): string {
  switch (value.kind) {
    case "uniform":
      return `${value.px}px`;
    case "asymmetric":
      return value.corners.map((n) => `${n}px`).join(" ");
    case "asymmetric8": {
      const [a, b, c, d, e, f, g, h] = value.corners;
      return `${a}px ${b}px ${c}px ${d}px / ${e}px ${f}px ${g}px ${h}px`;
    }
    case "organic":
      return value.shorthand;
  }
}
