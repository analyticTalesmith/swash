/**
 * Radius engine — component-role catalog.
 *
 * Spec: .claude/docs/planning/tools/radius.md §2 (cold start defaults),
 * §8.2 (role table), §9.2.3 (component-tier emission), §15 (default-gap
 * fallback note).
 *
 * The catalog lists every component role the v1 surface area binds, plus
 * each role's structural kind and default UDS binding. Designer overrides
 * (per-snapshot `roles` field) and preset overrides (`roleOverrides`)
 * layer on top — see `resolve.ts`.
 *
 * Key invariants:
 *  - The catalog default mirrors UDS §2 cold-start bindings (button=
 *    interactive, card=lg, input=sm, dialog=xl, badge=md, chip=interactive,
 *    surface=md, overlay=lg, tag=pill, avatar=pill). Spec §2 lists
 *    dialog=`lg`; §9.2.3 emits `--comp-dialog-radius: var(--sem-radius-xl)`
 *    — the §9.2.3 emission shape is authoritative.
 *  - Triad-content roles (`card-content`, `dialog-content`) DO NOT carry
 *    an alias binding; they compute from their container's resolved px
 *    via the `max(0px, calc(outer - inset))` formula.
 *  - Container roles (`card`, `dialog`, `overlay`, `surface`) emit a
 *    nesting triad even when the Spacing tool isn't bound — the
 *    `defaultGapPx` carries the fallback inset (spec §15 risk-table row).
 */

import type { RoleBinding, RoleId, RoleSpec, TshirtAlias } from "../types";

/** All 12 catalog roles in spec order (§8.2 + the 2 `*-content` siblings). */
export const ALL_ROLE_IDS: readonly RoleId[] = [
  "button",
  "card",
  "card-content",
  "input",
  "dialog",
  "dialog-content",
  "badge",
  "chip",
  "surface",
  "overlay",
  "tag",
  "avatar",
] as const;

/** Helper: build an alias-kind binding. */
const alias = (a: TshirtAlias): RoleBinding => ({ kind: "alias", alias: a });

/**
 * The 12 catalog entries.
 *
 * Container-default gaps are drawn from the Spacing tool's canonical
 * `card-inset` (12px) for card-class containers and a slightly larger
 * gap for dialogs (24px) reflecting their internal padding norms. The
 * Spacing tool's exported values override these at consumer-side CSS
 * resolution time (per architecture §9.5 cross-tool input mechanism).
 */
export const ROLE_CATALOG: Record<RoleId, RoleSpec> = {
  button: {
    id: "button",
    kind: "standard",
    defaultBinding: alias("interactive"),
  },
  card: {
    id: "card",
    kind: "triad-container",
    defaultBinding: alias("lg"),
    defaultGapPx: 12,
  },
  "card-content": {
    id: "card-content",
    kind: "triad-content",
    defaultBinding: alias("none"),
    containerRoleId: "card",
  },
  input: {
    id: "input",
    kind: "standard",
    defaultBinding: alias("sm"),
  },
  dialog: {
    id: "dialog",
    kind: "triad-container",
    defaultBinding: alias("xl"),
    defaultGapPx: 24,
  },
  "dialog-content": {
    id: "dialog-content",
    kind: "triad-content",
    defaultBinding: alias("none"),
    containerRoleId: "dialog",
  },
  badge: {
    id: "badge",
    kind: "standard",
    defaultBinding: alias("md"),
  },
  chip: {
    id: "chip",
    kind: "standard",
    defaultBinding: alias("interactive"),
  },
  surface: {
    id: "surface",
    kind: "triad-container",
    defaultBinding: alias("md"),
    defaultGapPx: 16,
  },
  overlay: {
    id: "overlay",
    kind: "triad-container",
    defaultBinding: alias("lg"),
    defaultGapPx: 16,
  },
  tag: {
    id: "tag",
    kind: "standard",
    defaultBinding: alias("pill"),
  },
  avatar: {
    id: "avatar",
    kind: "standard",
    defaultBinding: alias("pill"),
  },
};

/** Returns the catalog entry for a role, or null when unknown. */
export function getRoleSpec(roleId: RoleId): RoleSpec | null {
  return ROLE_CATALOG[roleId] ?? null;
}

/**
 * The container roles that emit a nesting triad. Used by `compile.ts` to
 * decide whether to emit the inset + content-radius siblings alongside
 * the outer radius token.
 */
export function isTriadContainer(roleId: RoleId): boolean {
  return ROLE_CATALOG[roleId]?.kind === "triad-container";
}

/** The content sibling roles paired to a triad container. */
export function isTriadContent(roleId: RoleId): boolean {
  return ROLE_CATALOG[roleId]?.kind === "triad-content";
}
