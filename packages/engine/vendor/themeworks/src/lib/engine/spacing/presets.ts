/**
 * Spacing engine - preset definitions.
 *
 * Spec: .claude/docs/planning/tools/spacing.md sec 3.3 (named system
 * presets) and sec 5.1 (t-shirt mapping table).
 *
 * Five preset bundles: Tailwind default (cold start), Material 3, Apple
 * HIG, Carbon, Fluent 2. Per spec sec 3.1 Polaris is N/A (Shopify Polaris
 * uses the Tailwind spacing scale directly; no characteristic spacing
 * primitive worth representing as a separate preset).
 *
 * Each preset lists its canonical step values verbatim per spec sec 3.3;
 * tests in __tests__/presets.test.ts verify byte-equivalence against
 * those tables.
 *
 * All five presets ship `curveShape: "authored"`. None of their published
 * step tables reproduce from a single `baseline × index` (or geometric)
 * formula — they're hand-authored ladders even when the originating system
 * (Tailwind / Material 3 / Apple HIG) describes itself as "linear-on-an-Npx-
 * baseline" colloquially. Switching the UI curve shape to "linear" or
 * "geometric" explicitly opts OUT of the preset's table and uses the
 * formula instead (per spec §3.4: "Toggling back from `authored` to
 * `linear` / `geometric` recomputes from the formula; authored values are
 * discarded").
 *
 * Cross-check + authoring notes (F1c):
 *
 *  - Tailwind default matches the Tailwind v4 stock spacing ladder
 *    (4px = 0.25rem baseline). Step 900 = 2.5rem because Tailwind skips
 *    2.25 in its own ladder; spec calls this out.
 *  - Material 3 comfortable matches Tailwind default exactly (Material 3
 *    ships 4dp basis = same 0.25rem baseline). Density variants
 *    (cozy / compact) multiply steps below 800 by 0.875 / 0.75 snapped to
 *    0.125rem grain; steps 800 and up are unaffected per spec.
 *  - Apple HIG publishes 11 canonical steps on an 8pt baseline (0.5rem).
 *    The 6 unmapped steps (50, 700, 900, 1100, 1300, 1400) stay unbound
 *    in the preset steps table and do not emit refs for Apple HIG.
 *  - Carbon: @carbon/layout publishes spacing-01..spacing-09
 *    (2, 4, 8, 12, 16, 24, 32, 40, 48 px). Spec extends with
 *    spacing-10..spacing-13 and steps 1300..1600 to fill the 17-step
 *    ladder. The 01-09 values match the published @carbon/layout source
 *    on carbondesignsystem.com; the extension is the spec-authored
 *    decision.
 *  - Fluent 2: spacingHorizontal XXS..XXXL covers steps 50..900. Steps
 *    1000..1600 are spec-authored extensions past the published Fluent
 *    table.
 *
 * Per-system t-shirt maps come from spec sec 5.1 - total 8 aliases x 5
 * systems. Each preset binds all 8 aliases (totality per spec table).
 */

import type {
  CanonicalSpacingStepId,
  SpacingPreset,
  SpacingSystem,
  TshirtAlias,
} from "./types";

// ============================================================
// Per-preset fluid defaults (spec §3.6)
// ============================================================

/**
 * Default per-step fluid-on flags shared across all 5 presets.
 *
 * Spec §3.6: steps 0–600 off (component internals), step 700 off (adjacent
 * to threshold; designers flip per project), steps 800–1600 on
 * (layout-level values benefit from viewport scaling).
 *
 * Spec §3.3 does not enumerate per-system divergences; the 5 systems share
 * this baseline. Per-system override is left to slice 1e / 1h authoring.
 */
const DEFAULT_FLUID_ON_STEPS: readonly CanonicalSpacingStepId[] = [
  "800",
  "900",
  "1000",
  "1100",
  "1200",
  "1300",
  "1400",
  "1600",
];

const DEFAULT_FLUID_DEFAULTS: Partial<Record<CanonicalSpacingStepId, boolean>> =
  DEFAULT_FLUID_ON_STEPS.reduce<
    Partial<Record<CanonicalSpacingStepId, boolean>>
  >((acc, step) => {
    acc[step] = true;
    return acc;
  }, {});

// ============================================================
// Tailwind default - cold-start preset (spec sec 3.3, 5.1)
// ============================================================

const tailwindDefault: SpacingPreset = {
  id: "tailwind-default",
  label: "Tailwind default",
  universal: {
    baselineUnit: 0.25,
    curveShape: "authored",
    stepCount: 17,
  },
  steps: {
    "0": 0,
    "50": 0.125,
    "100": 0.25,
    "200": 0.5,
    "300": 0.75,
    "400": 1,
    "500": 1.25,
    "600": 1.5,
    "700": 1.75,
    "800": 2,
    "900": 2.5,
    "1000": 3,
    "1100": 3.5,
    "1200": 4,
    "1300": 5,
    "1400": 6,
    "1600": 8,
  },
  tshirtMap: {
    "2xs": "50",
    xs: "100",
    sm: "200",
    md: "400",
    lg: "600",
    xl: "800",
    "2xl": "1000",
    "3xl": "1200",
  },
  fluidDefaults: { ...DEFAULT_FLUID_DEFAULTS },
};

// ============================================================
// Material 3 - comfortable / cozy / compact (spec sec 3.3, 3.5, 5.1)
// ============================================================

const material3Comfortable: SpacingPreset = {
  id: "material-3",
  label: "Material 3 (comfortable)",
  universal: {
    baselineUnit: 0.25,
    curveShape: "authored",
    stepCount: 17,
  },
  steps: { ...tailwindDefault.steps },
  tshirtMap: { ...tailwindDefault.tshirtMap },
  fluidDefaults: { ...DEFAULT_FLUID_DEFAULTS },
};

// Cozy: multiply steps below 800 by 0.875, snap to 0.125rem grain.
const material3Cozy: SpacingPreset = {
  id: "material-3",
  label: "Material 3 (cozy)",
  universal: {
    baselineUnit: 0.25,
    curveShape: "authored",
    stepCount: 17,
  },
  steps: {
    "0": 0,
    "50": 0.125,
    "100": 0.25,
    "200": 0.5,
    "300": 0.625,
    "400": 0.875,
    "500": 1.125,
    "600": 1.375,
    "700": 1.5,
    "800": 2,
    "900": 2.5,
    "1000": 3,
    "1100": 3.5,
    "1200": 4,
    "1300": 5,
    "1400": 6,
    "1600": 8,
  },
  tshirtMap: { ...tailwindDefault.tshirtMap },
  fluidDefaults: { ...DEFAULT_FLUID_DEFAULTS },
};

// Compact: multiply steps below 800 by 0.75, snap to 0.125rem grain.
const material3Compact: SpacingPreset = {
  id: "material-3",
  label: "Material 3 (compact)",
  universal: {
    baselineUnit: 0.25,
    curveShape: "authored",
    stepCount: 17,
  },
  steps: {
    "0": 0,
    "50": 0.125,
    "100": 0.25,
    "200": 0.375,
    "300": 0.625,
    "400": 0.75,
    "500": 1,
    "600": 1.125,
    "700": 1.375,
    "800": 2,
    "900": 2.5,
    "1000": 3,
    "1100": 3.5,
    "1200": 4,
    "1300": 5,
    "1400": 6,
    "1600": 8,
  },
  tshirtMap: { ...tailwindDefault.tshirtMap },
  fluidDefaults: { ...DEFAULT_FLUID_DEFAULTS },
};

// ============================================================
// Apple HIG (spec sec 3.3, 5.1)
// ============================================================

// Apple HIG: 11 canonical steps, 8pt baseline (0.5rem). 6 unmapped
// canonical steps stay unbound and do not emit refs for Apple HIG.
const appleHig: SpacingPreset = {
  id: "apple-hig",
  label: "Apple HIG",
  universal: {
    baselineUnit: 0.5,
    curveShape: "authored",
    stepCount: 11,
  },
  steps: {
    "0": 0,
    "100": 0.5,
    "200": 1,
    "300": 1.5,
    "400": 2,
    "500": 2.5,
    "600": 3,
    "800": 4,
    "1000": 5,
    "1200": 6,
    "1600": 8,
  },
  tshirtMap: {
    "2xs": "100",
    xs: "100",
    sm: "200",
    md: "300",
    lg: "400",
    xl: "600",
    "2xl": "800",
    "3xl": "1000",
  },
  // Apple HIG omits steps 900/1100/1300/1400 from its 11-step ladder. Fluid
  // defaults restrict to the steps the preset actually publishes; the rest
  // stay fluid-off because they aren't sampled at all.
  fluidDefaults: {
    "800": true,
    "1000": true,
    "1200": true,
    "1600": true,
  },
};

// ============================================================
// Carbon (IBM) - spec sec 3.3, 5.1
// ============================================================

// Carbon @carbon/layout published values (spacing-01..spacing-09) match
// carbondesignsystem.com. spacing-10..spacing-13 + steps 1300..1600 are
// spec-authored extensions per spec sec 3.3 to fill the 17-step ladder.
const carbon: SpacingPreset = {
  id: "carbon",
  label: "Carbon",
  universal: {
    baselineUnit: 0.125,
    curveShape: "authored",
    stepCount: 17,
  },
  steps: {
    "0": 0,
    "50": 0.125,
    "100": 0.25,
    "200": 0.5,
    "300": 0.75,
    "400": 1,
    "500": 1.5,
    "600": 2,
    "700": 2.5,
    "800": 3,
    "900": 4,
    "1000": 5,
    "1100": 6,
    "1200": 10,
    "1300": 12,
    "1400": 16,
    "1600": 20,
  },
  tshirtMap: {
    "2xs": "50",
    xs: "100",
    sm: "200",
    md: "400",
    lg: "500",
    xl: "700",
    "2xl": "900",
    "3xl": "1100",
  },
  fluidDefaults: { ...DEFAULT_FLUID_DEFAULTS },
};

// ============================================================
// Fluent 2 (Microsoft) - spec sec 3.3, 5.1
// ============================================================

// Fluent 2 spacingHorizontal XXS..XXXL covers steps 50..900. Steps
// 1000..1600 are spec-authored extensions past the published Fluent table.
const fluent2: SpacingPreset = {
  id: "fluent-2",
  label: "Fluent 2",
  universal: {
    baselineUnit: 0.25,
    curveShape: "authored",
    stepCount: 17,
  },
  steps: {
    "0": 0,
    "50": 0.125,
    "100": 0.25,
    "200": 0.5,
    "300": 0.625,
    "400": 0.75,
    "500": 1,
    "600": 1.25,
    "700": 1.5,
    "800": 2,
    "900": 2.5,
    "1000": 3,
    "1100": 4,
    "1200": 5,
    "1300": 6,
    "1400": 8,
    "1600": 10,
  },
  tshirtMap: {
    "2xs": "50",
    xs: "100",
    sm: "200",
    md: "400",
    lg: "600",
    xl: "800",
    "2xl": "1000",
    "3xl": "1200",
  },
  fluidDefaults: { ...DEFAULT_FLUID_DEFAULTS },
};

// ============================================================
// Registry
// ============================================================

/**
 * All 5 preset bundles keyed by system id (excludes custom). Material 3
 * appears once with the comfortable variant as the default; cozy/compact
 * are exposed via MATERIAL3_DENSITY_VARIANTS.
 */
export const PRESETS: Record<
  Exclude<SpacingSystem, "custom">,
  SpacingPreset
> = {
  "tailwind-default": tailwindDefault,
  "material-3": material3Comfortable,
  "apple-hig": appleHig,
  carbon: carbon,
  "fluent-2": fluent2,
};

/**
 * Material 3 density variants. The active density picks one of the three
 * step tables; comfortable is the cold-start default and equals
 * PRESETS material-3.
 */
export const MATERIAL3_DENSITY_VARIANTS: Record<
  "comfortable" | "cozy" | "compact",
  SpacingPreset
> = {
  comfortable: material3Comfortable,
  cozy: material3Cozy,
  compact: material3Compact,
};

/** Cold-start preset id per spec sec 2. */
export const COLD_START_PRESET_ID: SpacingSystem = "tailwind-default";

/**
 * Retrieve a preset by system id. Returns null for custom (the sentinel
 * for user-authored values; the UI clones from the most recent preset).
 */
export function getPreset(id: SpacingSystem): SpacingPreset | null {
  if (id === "custom") return null;
  return PRESETS[id];
}

/** Retrieve the Material 3 preset variant for the active density. */
export function getMaterial3Preset(
  density: "comfortable" | "cozy" | "compact" = "comfortable",
): SpacingPreset {
  return MATERIAL3_DENSITY_VARIANTS[density];
}

/**
 * Resolve a system+density pair to its active preset. Honors Material 3
 * density variants; falls back to Tailwind default when system is custom.
 */
export function resolvePreset(
  system: SpacingSystem,
  density?: "comfortable" | "cozy" | "compact",
): SpacingPreset {
  if (system === "material-3") {
    return getMaterial3Preset(density);
  }
  return getPreset(system) ?? PRESETS["tailwind-default"];
}

/** Re-exports for callers that need the alias enum without types import. */
export type { TshirtAlias, CanonicalSpacingStepId };
