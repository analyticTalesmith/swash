/**
 * Radius engine — influence simulator engine (public API).
 *
 * Re-exports the three pure-function modules that operationalize the UDS
 * §9.4 Radius Influence Model:
 *
 *  - `zone.ts`   — classifyZone(outer, inset) -> 'within' | 'boundary' | 'free'
 *  - `triad.ts`  — computeInnerPx + container CSS emission
 *  - `walker.ts` — multi-level resolution for nested containers
 *
 * Consumers: compile.ts (CSS emission), the F10 InfluenceSimulator UI
 * primitive (live preview + zone badging), and any downstream tool that
 * needs to reason about the influence model.
 *
 * Spec: .claude/docs/planning/tools/radius.md §5 (influence simulator), §14 F7.
 */

export { classifyZone } from "./zone";
export type { InfluenceZone } from "./zone";

export {
  computeInnerPx,
  containerTriadTokenNames,
  emitContainerInsetPx,
  emitContainerTriadCss,
} from "./triad";
export type { ContainerTriadTokenNames } from "./triad";

export { walkLevels } from "./walker";
export type { NestingLevel, ResolvedLevel } from "./walker";
