/**
 * Corner-style generator — asymmetric (per-corner authoring).
 *
 * Emits the 4-value (`TL TR BR BL`) or 8-value (`TL TR BR BL / TLy TRy BRy
 * BLy`) `border-radius` shorthand. When the snapshot says
 * `cornerStyle: 'asymmetric'` but a particular step is still authored as
 * `kind: 'uniform'`, the generator derives a default asymmetric pattern
 * from the uniform value per spec §4.4 ("Add-new defaults from current
 * system"): the uniform px × `(1.0 / 2.0 / 1.0 / 2.0)` gives a recognizably
 * asymmetric shape without hiding the uniform value behind a 4-value form
 * that visually matches the original.
 *
 * Pill / step 9999 stays uniform; the 2× pattern would push it past sane
 * shorthand bounds and the spec already exempts pill from style mutations
 * (the alias-pill chain is a separate semantic concept).
 *
 * Spec: .claude/docs/planning/tools/radius.md §3.5 (asymmetric row), §4.4
 * (default asymmetric on style switch), §9.2.1 (4-value shorthand emission).
 */

import { renderStepValue } from "../shared/render-step-value";
import type { RadiusStepValue } from "../types";
import type { CornerStyleDecls } from "./types";

/** Threshold at which uniform values are treated as pill-like and skipped. */
const PILL_THRESHOLD_PX = 9999;

/** Default per-corner multiplier for uniform -> asymmetric promotion. */
const DEFAULT_ASYMMETRIC_PATTERN: readonly [number, number, number, number] = [
  1, 2, 1, 2,
];

export function applyAsymmetric(value: RadiusStepValue): CornerStyleDecls {
  if (value.kind === "uniform") {
    if (value.px >= PILL_THRESHOLD_PX) {
      // Pill stays uniform — see header doc.
      return { borderRadius: renderStepValue(value) };
    }
    const promoted: RadiusStepValue = {
      kind: "asymmetric",
      corners: [
        value.px * DEFAULT_ASYMMETRIC_PATTERN[0],
        value.px * DEFAULT_ASYMMETRIC_PATTERN[1],
        value.px * DEFAULT_ASYMMETRIC_PATTERN[2],
        value.px * DEFAULT_ASYMMETRIC_PATTERN[3],
      ],
    };
    return { borderRadius: renderStepValue(promoted) };
  }

  // Already asymmetric / asymmetric8 / organic — pass through.
  return { borderRadius: renderStepValue(value) };
}
