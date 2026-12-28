/**
 * Radius engine — role binding resolution.
 *
 * Spec: .claude/docs/planning/tools/radius.md §9.2.3 (component-tier
 * emission), §10.1 (`RoleBinding` discriminated union), §15 (default-gap
 * fallback for triad containers).
 *
 * Resolution precedence (highest first):
 *  1. Snapshot-level user override (`snapshot.roles[id]`).
 *  2. Preset-level override (`preset.roleOverrides[id]`).
 *  3. Catalog default (`ROLE_CATALOG[id].defaultBinding`).
 *
 * `resolveRole` returns the binding decision plus enough metadata for the
 * emitter to render the right CSS. For triad-content roles the resolution
 * walks back to the container; the inner-radius emission lives in the
 * compiler (`compile.ts`) so it can interpolate the prefix.
 */

import { ROLE_CATALOG, getRoleSpec } from "./catalog";
import type {
  RadiusPreset,
  RoleBinding,
  RoleId,
  RoleSpec,
  TshirtAlias,
} from "../types";

/**
 * Resolved-role record produced by `resolveRole`. Carries enough detail
 * for the compiler to emit the role's component-tier token without
 * re-walking the catalog or the preset.
 */
export interface ResolvedRole {
  roleId: RoleId;
  spec: RoleSpec;
  /** The binding that won the precedence chain. */
  binding: RoleBinding;
  /** When the winning binding is alias-kind, the alias name. */
  alias?: TshirtAlias;
  /** When the winning binding is pinned-kind, the literal px value. */
  pinnedPx?: number;
  /**
   * The inset px the container's triad will use. Defined only on roles
   * with `spec.kind === 'triad-container'`. Sourced from the catalog's
   * `defaultGapPx` until the Spacing tool's value is bound at CSS
   * resolution time (per architecture §9.5).
   */
  defaultGapPx?: number;
}

/**
 * Resolve a single role against the precedence chain. Falls back
 * defensively to the catalog default when the role is missing from the
 * preset override and the snapshot.
 *
 * Throws TypeError when the role id is not in the catalog. Catalog
 * coverage is exhaustive over `RoleId`; an out-of-range id at runtime
 * indicates a schema/typing divergence and is worth surfacing.
 */
export function resolveRole(
  roleId: RoleId,
  preset: RadiusPreset,
  snapshotRoles?: Partial<Record<RoleId, RoleBinding>>,
): ResolvedRole {
  const spec = getRoleSpec(roleId);
  if (!spec) {
    throw new TypeError(
      `Unknown radius role "${roleId}". Catalog covers: ${Object.keys(ROLE_CATALOG).join(", ")}`,
    );
  }

  const snapshotOverride = snapshotRoles?.[roleId];
  const presetOverride = preset.roleOverrides?.[roleId];
  const binding: RoleBinding =
    snapshotOverride ?? presetOverride ?? spec.defaultBinding;

  const resolved: ResolvedRole = {
    roleId,
    spec,
    binding,
  };

  if (binding.kind === "alias") {
    resolved.alias = binding.alias;
  } else if (binding.kind === "pinned") {
    resolved.pinnedPx = binding.px;
  } else if (binding.kind === "triad") {
    // Triad-kind user bindings still resolve through the outer alias
    // for component-token emission; the inset source is consumed later
    // by the influence simulator (F7). Expose the outer alias here so
    // the standard alias emission path works.
    resolved.alias = binding.outerAlias;
  }

  if (spec.kind === "triad-container") {
    resolved.defaultGapPx = spec.defaultGapPx;
  }

  return resolved;
}

/**
 * Resolve every catalog role for a preset + optional snapshot overrides.
 * Returns a stable map keyed by role id; callers iterate in spec order
 * via `ALL_ROLE_IDS`.
 */
export function resolveAllRoles(
  preset: RadiusPreset,
  snapshotRoles?: Partial<Record<RoleId, RoleBinding>>,
): Record<RoleId, ResolvedRole> {
  const result = {} as Record<RoleId, ResolvedRole>;
  for (const roleId of Object.keys(ROLE_CATALOG) as RoleId[]) {
    result[roleId] = resolveRole(roleId, preset, snapshotRoles);
  }
  return result;
}
