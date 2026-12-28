/**
 * Radius engine — t-shirt alias module.
 *
 * Spec: .claude/docs/planning/tools/radius.md §9.2.2 (semantic emission),
 * §9.2.4 (Tailwind v4 export), role-registry §5.10.
 *
 * The t-shirt alias enum is the semantic-tier vocabulary that the role
 * catalog (F4) and exporters (F14) project onto. Each preset declares its
 * own alias -> step id binding so collapsed scales (Carbon) and extended
 * scales (Apple HIG, Material 3) can still share the alias surface.
 *
 * The 9 canonical aliases: none / xs / sm / md / lg / xl / interactive /
 * pill / organic. `xs` and `organic` are sparse — only emitted when the
 * active preset binds them (xs) or the active corner style is `organic`.
 */

import type { CanonicalStepId, RadiusPreset, TshirtAlias } from "../types";

/** The 9 canonical t-shirt aliases in spec order. */
export const ALL_TSHIRT_ALIASES: readonly TshirtAlias[] = [
  "none",
  "xs",
  "sm",
  "md",
  "lg",
  "xl",
  "interactive",
  "pill",
  "organic",
] as const;

/**
 * Resolve a t-shirt alias against a preset's tshirtMap.
 *
 * Returns the bound canonical step id, OR null when the preset does not
 * bind this alias (sparse-tier semantics).
 */
export function resolveTshirt(
  alias: TshirtAlias,
  preset: RadiusPreset,
): CanonicalStepId | null {
  return preset.tshirtMap[alias] ?? null;
}

/**
 * Returns the t-shirt aliases that this preset actually binds.
 * Used by the semantic-tier emitter (compile.ts) to skip unbound aliases.
 */
export function aliasesBoundByPreset(preset: RadiusPreset): TshirtAlias[] {
  return ALL_TSHIRT_ALIASES.filter(
    (alias): alias is TshirtAlias => preset.tshirtMap[alias] !== undefined,
  );
}
