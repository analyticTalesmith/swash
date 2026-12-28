/**
 * Corner-style generator — uniform.
 *
 * The default style: render the step value as-is. A `uniform` step value
 * becomes `<n>px`; the rare authored asymmetric/organic step value emitted
 * under a `uniform` snapshot is passed through verbatim. No `corner-shape`
 * declaration is emitted.
 *
 * Spec: .claude/docs/planning/tools/radius.md §3.5 (uniform row).
 */

import { renderStepValue } from "../shared/render-step-value";
import type { RadiusStepValue } from "../types";
import type { CornerStyleDecls } from "./types";

export function applyUniform(value: RadiusStepValue): CornerStyleDecls {
  return { borderRadius: renderStepValue(value) };
}
