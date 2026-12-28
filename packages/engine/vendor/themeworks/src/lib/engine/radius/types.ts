/**
 * Radius engine — types.
 *
 * Carries the F2 surface area for the scale + presets + t-shirt aliases.
 * Corner-style / influence / role-binding types extend this in F4-F7.
 *
 * Spec: .claude/docs/planning/tools/radius.md §1.2 (module inventory), §3
 * (system mode), §9.2 (tokens emitted), §10.1 (request body), §10.2 (response).
 *
 * Key invariants:
 *  - Step ids are stringy ("0" / "100" / ... / "pill"). Canonical = 7 steps;
 *    step count 5 trims; step count 9 inserts intermediates. See scale/steps.ts.
 *  - Radius is always px (UDS §9.3); rem/fluid inputs are rejected by
 *    `scale/unit-policy.ts`.
 *  - T-shirt aliases project the scale onto the semantic tier — the same
 *    aliases used by the role catalog and Tailwind v4 export.
 */

/**
 * Canonical reference scale step ids.
 *
 * Step count 7 (default): "0", "100", "200", "300", "400", "500", "pill".
 * Step count 5: drops "100" and "500" -> "0", "200", "300", "400", "pill".
 * Step count 9: inserts "50", "250", "350", "450" between the canonical
 *   seven for higher resolution (see spec §3.2).
 */
export type RadiusStepId =
  | "0"
  | "50"
  | "100"
  | "200"
  | "250"
  | "300"
  | "350"
  | "400"
  | "450"
  | "500"
  | "pill";

/** Number of reference steps that emit; configurable per universal params. */
export type RadiusStepCount = 5 | 7 | 9;

/** Curve shape — how the scale's numeric values progress across steps. */
export type RadiusCurveShape = "linear" | "geometric" | "authored";

/** Corner-style mechanism (spec §3.5 + §1.2 corner-style/ modules). */
export type CornerStyle = "uniform" | "continuous" | "asymmetric" | "organic";

/**
 * T-shirt alias enum — semantic-tier names. Maps to a step id per system.
 *
 * Spec: §1.2 (`shared/tshirt.ts`), §9.2.2 (semantic emission), §9.2.4
 * (Tailwind v4 export), role-registry §5.10.
 *
 * The `xs` slot is canonical in the role registry and Tailwind export even
 * though §9.2.2 omits it; presets that don't bind a value to `xs` skip its
 * emission (sparse semantic tier).
 */
export type TshirtAlias =
  | "none"
  | "xs"
  | "sm"
  | "md"
  | "lg"
  | "xl"
  | "interactive"
  | "pill"
  | "organic";

/**
 * Per-step value shape — the four corner styles emit different shapes.
 *
 * Spec §10.1 — request body's `RadiusStepValue` union.
 */
export type RadiusStepValue =
  | { kind: "uniform"; px: number }
  | { kind: "asymmetric"; corners: [number, number, number, number] }
  | {
      kind: "asymmetric8";
      corners: [number, number, number, number, number, number, number, number];
    }
  | { kind: "organic"; shorthand: string };

/**
 * System preset id — 6 design-system presets + 4 aesthetic encodings +
 * `custom` sentinel. Spec §3.1.
 */
export type SystemPresetId =
  | "uds-default"
  | "material-3"
  | "apple-hig"
  | "fluent-2"
  | "carbon"
  | "polaris"
  | "cottagecore-organic"
  | "brutalist-zero"
  | "pill-heavy-pharma"
  | "asymmetric-art-deco"
  | "custom";

/**
 * Universal-params shape per spec §3.2.
 */
export interface RadiusUniversalParams {
  stepCount: RadiusStepCount;
  curveShape: RadiusCurveShape;
  /** Only consulted when `curveShape === 'geometric'`. */
  geometricRatio?: number;
  pillValuePx: number;
  /** Only consulted when `cornerStyle === 'continuous'`; range [2, 4]. */
  squircleFactor?: number;
  jitter: number;
  irregularitySeed: number;
}

/**
 * Component-role catalog id. Spec §8.2 lists 11 designer-visible roles;
 * F3 schema (RoleIdSchema in `src/lib/schemas/radius-snapshot.ts`) adds
 * `dialog-content` to surface the 12th — the inner-radius half of the
 * dialog's nesting triad, parallel to `card-content`.
 *
 * The two `*-content` roles are NEVER user-bound to an alias directly —
 * they're computed from their container via the triad formula
 * `max(0px, calc(outer - inset))`. They appear in the catalog so consumers
 * (the override panel, the influence simulator, the API response) can
 * carry their identity.
 */
export type RoleId =
  | "button"
  | "card"
  | "card-content"
  | "input"
  | "dialog"
  | "dialog-content"
  | "badge"
  | "chip"
  | "surface"
  | "overlay"
  | "tag"
  | "avatar";

/**
 * Role binding shape — three kinds per spec §10.1 `RoleBinding`:
 *
 *  - `alias` (default) — the role resolves through a t-shirt alias.
 *  - `pinned` — literal px value bypasses the alias chain.
 *  - `triad` — container roles author the outer alias and the inset
 *    source; the content sibling computes from `max(0px, calc(...))`.
 *    Used when the designer wants a specific gap rather than the catalog
 *    default; F7 (influence simulator) consumes this kind.
 */
export type RoleBinding =
  | { kind: "alias"; alias: TshirtAlias }
  | { kind: "pinned"; px: number }
  | {
      kind: "triad";
      outerAlias: TshirtAlias;
      insetSource: "spacing-tool" | { kind: "literal"; px: number };
    };

/**
 * Role spec — the catalog entry per role. Records the role's structural
 * kind (whether it's a triad container / triad content / standard role)
 * and its default catalog binding + gap.
 *
 * `defaultGapPx` is the fallback inset for container roles when the
 * Spacing tool isn't bound. Spec §15 mitigation: "each role has a
 * `defaultGapPx` field. The triad always emits a valid token; the gap
 * value is either Spacing-sourced or numeric-fallback."
 */
export type RoleKind = "standard" | "triad-container" | "triad-content";

export interface RoleSpec {
  id: RoleId;
  kind: RoleKind;
  /**
   * Default binding for the role. Container roles still carry an alias
   * binding for the outer radius; the triad emission flows from the
   * `kind === 'triad-container'` discriminator + the resolved alias.
   *
   * Triad-content roles (`card-content`, `dialog-content`) bind to their
   * container in the `containerRoleId` field instead of an alias.
   */
  defaultBinding: RoleBinding;
  /** Only present on `triad-container` roles. Px fallback for the inset. */
  defaultGapPx?: number;
  /** Only present on `triad-content` roles. References the container. */
  containerRoleId?: RoleId;
}

/**
 * Snapshot — serializable input contract. Carries the system + universal
 * params + per-step values + optional per-role overrides + (F9) optional
 * per-step user overrides. Theme overrides land in F15 (theme tier).
 *
 * Field shape mirrors `RadiusSnapshotSchema` in
 * `src/lib/schemas/radius-snapshot.ts` so the codec can round-trip without a
 * separate decoded-type fork. `overrides` / `themeOverrides` / `prefix` are
 * all OPTIONAL and absent from the cold-start snapshot returned by
 * `snapshotFromPreset(preset)`.
 */
export interface RadiusSnapshot {
  version: 1;
  systemPreset: SystemPresetId;
  universal: RadiusUniversalParams;
  cornerStyle: CornerStyle;
  /** Per-step values for the active step count's canonical step list. */
  steps: Partial<Record<RadiusStepId, RadiusStepValue>>;
  /**
   * Per-step user overrides (F9 customize surface). Overlays on top of the
   * preset/snapshot `steps` at compile time — i.e. compile merges
   * `preset.steps` ∪ `snapshot.steps` ∪ `snapshot.overrides`. Spec §4.
   */
  overrides?: Partial<Record<RadiusStepId, RadiusStepValue>>;
  /**
   * Per-role binding overrides. Roles not present in the map fall through
   * to the active preset's roleOverrides (if any) and then to the catalog
   * defaults.
   */
  roles?: Partial<Record<RoleId, RoleBinding>>;
  /**
   * Per-theme (light / dark) alias rebinding (F15). Optional at v1.
   */
  themeOverrides?: {
    light?: Partial<Record<TshirtAlias, CanonicalStepId>>;
    dark?: Partial<Record<TshirtAlias, CanonicalStepId>>;
  };
  /**
   * Project CSS-variable prefix override (per CLAUDE.md; default `tw`). When
   * absent the engine emits with the default prefix.
   */
  prefix?: string;
}

/**
 * Step ids that every preset defines at the canonical 7-step granularity.
 * Distinct from `RadiusStepId` (which includes the 9-step intermediates).
 */
export type CanonicalStepId =
  "0" | "100" | "200" | "300" | "400" | "500" | "pill";

/**
 * Preset bundle — the data shape `presets.ts` exports for each named system.
 * Carries the universal-param defaults + per-step canonical values + the
 * default corner style + the t-shirt alias map.
 */
export interface RadiusPreset {
  id: SystemPresetId;
  label: string;
  cornerStyle: CornerStyle;
  universal: RadiusUniversalParams;
  /** Per-step canonical values at step count 7. */
  steps: Record<CanonicalStepId, RadiusStepValue>;
  /**
   * T-shirt alias -> step id binding for this preset. Aliases not present
   * mean "skip emission" (e.g., `organic` only present when the active
   * style emits organic refs).
   */
  tshirtMap: Partial<Record<TshirtAlias, CanonicalStepId>>;
  /**
   * Per-system role-binding overrides. Spec §15 mitigation: "Lock the v1
   * mappings to the per-system table in §3.3.x; rebinding is per-designer
   * at use-time, not editable in the preset."
   *
   * The catalog default bindings (UDS) apply when this is absent; the
   * preset overrides apply on top. Designer overrides (the snapshot's
   * `roles` field) win over both.
   *
   * Most design-system presets achieve their distinct shape through the
   * `tshirtMap` (Material's md→step 300, Carbon's collapsed mid-steps,
   * etc.) rather than role rebinding. Aesthetic presets occasionally need
   * role rebinding (e.g., pill-heavy-pharma binding `input` and `badge`
   * to `pill` even though their tshirtMap matches UDS conventions).
   */
  roleOverrides?: Partial<Record<RoleId, RoleBinding>>;
}

/**
 * Compiled output — what consumers read after running `compile(snapshot)`.
 *
 * F4 populates `compTokens` with per-role component-token aliases plus
 * the nesting-triad chains (`comp-card-inset`, `comp-card-content-radius`)
 * for container roles. Future slices extend: F5/F6 add organic + jitter
 * emission; F7 wires the influence simulator's live triad recomputation.
 */
export interface CompiledRadiusOutput {
  refTokens: Record<string, string>;
  semTokens: Record<string, string>;
  compTokens: Record<string, string>;
}
