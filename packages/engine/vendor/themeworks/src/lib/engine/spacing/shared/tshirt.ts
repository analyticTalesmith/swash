/**
 * Spacing engine — t-shirt alias module.
 *
 * Spec: .claude/docs/planning/tools/spacing.md §5.1 (per-system mapping
 * table) + §9.2.3 (semantic-tier emission).
 *
 * The 8-alias enum (2xs..3xl) projects the reference tier onto the
 * semantic tier — the same surface the role catalog (F4) and the Tailwind
 * v4 export (F1m) consume. Each preset declares its own alias -> canonical
 * step id binding; bindings are total for every preset (spec §5.1 table
 * shows all 5 systems × all 8 aliases).
 */

import type {
  CanonicalSpacingStepId,
  SpacingPreset,
  TshirtAlias,
} from "../types";

/** The 8 canonical t-shirt aliases in spec order (smallest -> largest). */
export const ALL_TSHIRT_ALIASES: readonly TshirtAlias[] = [
  "2xs",
  "xs",
  "sm",
  "md",
  "lg",
  "xl",
  "2xl",
  "3xl",
] as const;

/**
 * Resolve a t-shirt alias against a preset's tshirtMap. Returns the bound
 * canonical step id; every preset binds every alias (spec §5.1 totality),
 * so this never returns undefined for the 5 named presets.
 */
export function resolveTshirt(
  alias: TshirtAlias,
  preset: SpacingPreset,
): CanonicalSpacingStepId {
  return preset.tshirtMap[alias];
}

/**
 * Returns the t-shirt aliases bound by the preset whose step is also
 * present in the preset's `steps` table — i.e., the aliases that will emit
 * a real semantic-tier `var(--…)` reference.
 *
 * Apple HIG's published table omits some canonical steps; if a preset's
 * tshirtMap binds an alias to a step it doesn't define, the alias is
 * dropped from the semantic-tier emission (sparse-tier semantics, same
 * pattern as the Radius t-shirt module).
 */
export function aliasesBoundByPreset(preset: SpacingPreset): TshirtAlias[] {
  return ALL_TSHIRT_ALIASES.filter((alias) => {
    const stepId = preset.tshirtMap[alias];
    return preset.steps[stepId] !== undefined;
  });
}
