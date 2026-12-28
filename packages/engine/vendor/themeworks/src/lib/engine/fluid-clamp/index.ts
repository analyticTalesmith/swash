/**
 * Shared fluid-clamp primitive — public API.
 *
 * Consumed by Typography, Type Scale, and (planned) Spacing / Radius / Grid
 * tools. Pure functions: same inputs always produce same outputs.
 *
 * Spec: .claude/docs/planning/tools/spacing.md §1.2 (extraction rationale).
 *       .claude/docs/planning/tools/tools-architecture.md §9.11 (lock).
 */

export { computeFluidBounds, buildFluidClamp } from "./fluid";
export type { FluidBounds, FluidClampInput } from "./fluid";
