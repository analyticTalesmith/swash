/**
 * Spacing engine — types.
 *
 * F1c carries the surface area for the fixed reference scale + 5 preset
 * systems + t-shirt aliases. Fluid scale (F1d), Zod schema (F1e), purpose
 * tokens (F1f), URL codec (F1g), and beyond extend this in later slices.
 *
 * Spec: .claude/docs/planning/tools/spacing.md §1.2 (module inventory) +
 * §3 (parameter shape) + §9 (output contract).
 *
 * Key invariants:
 *  - Step ids are stringy ("0" / "50" / ... / "1600"). Canonical = 17 steps;
 *    step count 11 trims; step count 25 inserts intermediates. See
 *    fixed/steps.ts for the canonical list.
 *  - Fixed scale is always rem (UDS spacing §9.2.1). Px is a presentation
 *    detail (snapped to integer pixels at common viewport roots).
 *  - T-shirt aliases project the reference tier onto the semantic tier —
 *    the same 8 aliases used by the role catalog (2xs..3xl) and the
 *    Tailwind v4 export.
 *  - The output `compTokens` field is the FLAT top-level surface per
 *    architecture §9.8 — purpose tokens (card-inset, section-gap, etc.)
 *    land in `semTokens` per §9.2.4. F1c emits empty compTokens; F1f
 *    populates purpose-token bindings into `semTokens`.
 */

/**
 * All step ids appearing across step counts 11, 17, and 25.
 *
 * Step count 17 (default): 0 / 50 / 100 / 200 / 300 / 400 / 500 / 600 /
 *   700 / 800 / 900 / 1000 / 1100 / 1200 / 1300 / 1400 / 1600.
 * Step count 11: drops {50, 700, 900, 1100, 1300}. (Spec §3.2 lists 1500
 *   as a drop too; 1500 is absent from the canonical 17 anyway.)
 * Step count 25: inserts {25, 75, 150, 250, 350, 450, 550, 650, 750}.
 */
export type SpacingStepId =
  | "0"
  | "25"
  | "50"
  | "75"
  | "100"
  | "150"
  | "200"
  | "250"
  | "300"
  | "350"
  | "400"
  | "450"
  | "500"
  | "550"
  | "600"
  | "650"
  | "700"
  | "750"
  | "800"
  | "900"
  | "1000"
  | "1100"
  | "1200"
  | "1300"
  | "1400"
  | "1600";

/**
 * Canonical step ids appearing in every preset system's published table —
 * the 17-step ladder per spec §3.2. Distinct from `SpacingStepId`, which
 * also includes the 25-step intermediates.
 *
 * Apple HIG publishes 11 of these canonical steps (step count = 11);
 * presets that omit a canonical step simply don't bind a value there.
 */
export type CanonicalSpacingStepId =
  | "0"
  | "50"
  | "100"
  | "200"
  | "300"
  | "400"
  | "500"
  | "600"
  | "700"
  | "800"
  | "900"
  | "1000"
  | "1100"
  | "1200"
  | "1300"
  | "1400"
  | "1600";

/** Number of reference steps that emit; configurable per universal params. */
export type SpacingStepCount = 11 | 17 | 25;

/** Curve shape — how the scale's numeric values progress across steps. */
export type SpacingCurveShape = "linear" | "geometric" | "authored";

/** Named system presets (spec §3.1). `custom` lands when any value diverges. */
export type SpacingSystem =
  | "tailwind-default"
  | "material-3"
  | "apple-hig"
  | "carbon"
  | "fluent-2"
  | "custom";

/** Material 3 density variants (spec §3.5). */
export type SpacingDensity = "comfortable" | "cozy" | "compact";

/**
 * T-shirt alias enum — semantic-tier names (spec §5.1).
 *
 * Eight aliases: 2xs / xs / sm / md (default) / lg / xl / 2xl / 3xl. Each
 * maps to a canonical step id per system; see `shared/tshirt.ts`.
 */
export type TshirtAlias =
  "2xs" | "xs" | "sm" | "md" | "lg" | "xl" | "2xl" | "3xl";

/**
 * Universal-params shape (spec §3.2 universal-parameter table). Fluid-only
 * viewport anchors (`fluidViewportMin` / `fluidViewportMax`) are optional
 * universal-params fields added in F1d alongside the fluid scale; presets
 * may leave them undefined and the compiler defaults to 20rem / 90rem
 * (=320px / =1440px at 16px root) per spec §3.2.
 */
export interface SpacingUniversalParams {
  /** Baseline unit in rem; one of {0.125, 0.25, 0.5, 1} or custom in range. */
  baselineUnit: number;
  curveShape: SpacingCurveShape;
  stepCount: SpacingStepCount;
  /** Only consulted when `curveShape === 'geometric'`. */
  geometricRatio?: number;
  /** Fluid viewport min in rem (default 20 = 320px at 16px root). */
  fluidViewportMin?: number;
  /** Fluid viewport max in rem (default 90 = 1440px at 16px root). */
  fluidViewportMax?: number;
}

/**
 * Per-step fluid anchor pair (spec §3.7). `min` is the rem value at
 * viewport-min; `max` is the rem value at viewport-max. Slope is derived
 * by the compiler — surfacing it here would leak implementation detail
 * (spec §3.7 explicitly rejects `{ min, max, slope }` authoring).
 */
export interface SpacingFluidAnchors {
  min: number;
  max: number;
}

/** Fluid-scale shape carried by a snapshot (spec §3.6 + §3.7). */
export interface SpacingFluidScale {
  /** Per-step on/off flags. Steps absent or `false` emit fixed-only. */
  enabled: Partial<Record<CanonicalSpacingStepId, boolean>>;
  /**
   * Per-step anchor authoring. If absent for a fluid-enabled step, the
   * compiler derives defaults via the ×0.75 / ×1.25 heuristic per spec §3.7.
   */
  anchors?: Partial<Record<CanonicalSpacingStepId, SpacingFluidAnchors>>;
}

/**
 * Snapshot — serializable input contract.
 *
 * Carries the system + universal params + active density (Material 3 only)
 * + per-step fluid scale authoring (F1d). T-shirt rebindings, purpose-token
 * bindings, per-step rem overrides, and the prefix field extend this in
 * F1e / F1f / F4 onward.
 */
export interface SpacingSnapshot {
  version: 1;
  system: SpacingSystem;
  density?: SpacingDensity;
  universal: SpacingUniversalParams;
  /** Per-step fluid authoring; absent = fluid-disabled across the board. */
  fluid?: SpacingFluidScale;
}

/**
 * Preset bundle — what `presets.ts` exports for each named system.
 *
 * Carries the universal-param defaults + per-step canonical rem values +
 * the t-shirt alias map. Material 3's three density variants live as
 * sibling preset definitions inside `presets.ts` (the system id stays
 * `material-3`; the active density chooses one of the three step tables).
 *
 * Step values are rem numbers. The compiler stringifies them at emit time
 * via `renderStepValue` (rem unit suffix).
 */
export interface SpacingPreset {
  id: Exclude<SpacingSystem, "custom">;
  label: string;
  universal: SpacingUniversalParams;
  /** Per-step canonical rem values for the active density. Steps not
   *  present in the preset are not emitted by that preset (Apple HIG
   *  publishes 11 of the 17 canonical steps; the rest stay unbound and
   *  don't emit). */
  steps: Partial<Record<CanonicalSpacingStepId, number>>;
  /**
   * T-shirt alias -> canonical step id binding for this preset.
   *
   * Per spec §5.1 every preset binds all 8 aliases; the table is total.
   */
  tshirtMap: Record<TshirtAlias, CanonicalSpacingStepId>;
  /**
   * Per-step default fluid-on flags for this preset (spec §3.3 / §3.6).
   * Steps absent or `false` emit fixed-only. The snapshot's `fluid.enabled`
   * overrides per-step when present. Anchors are derived via the ×0.75 /
   * ×1.25 heuristic unless the snapshot supplies explicit anchors.
   */
  fluidDefaults?: Partial<Record<CanonicalSpacingStepId, boolean>>;
}

/**
 * Compiled output — what consumers read after running `compile(snapshot)`.
 *
 * F1c populates `refTokens` and `semTokens`; `compTokens` lands empty (F1f
 * adds purpose-token component aliases into `semTokens`, not `compTokens`,
 * because per spec §9.2.4 purpose tokens are semantic-tier emissions).
 *
 * Shape follows the locked FLAT contract per architecture §9.8: no
 * `purposeTokens.fixed/fluid` nesting; everything lives at top level.
 */
export interface CompiledSpacingOutput {
  refTokens: Record<string, string>;
  semTokens: Record<string, string>;
  compTokens: Record<string, string>;
}
