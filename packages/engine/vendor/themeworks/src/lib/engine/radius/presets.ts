/**
 * Radius engine — preset definitions.
 *
 * Spec: .claude/docs/planning/tools/radius.md §3.3 (named system presets)
 * and §3.4 (aesthetic-encoding presets).
 *
 * Ten preset bundles total: 6 design-system + 4 aesthetic. Each lists the
 * canonical 7-step values verbatim per the spec's table; tests in
 * `__tests__/presets.test.ts` verify byte-equivalence against those tables.
 *
 * Authoring notes / open-question resolution:
 *  - Open question #1 (UDS default vs Tailwind default): resolved to
 *    `uds-default` per spec §2 cold start. The "Pick one before F2" caveat
 *    is satisfied by honoring the chosen default.
 *  - Open question #3 (Material 3 largeIncreased = 36px): spec §3.3.2
 *    collapses Large and LargeIncreased into step 500 at 28px. Honored.
 *  - Open question #4 (Polaris values pending verification): spec §3.3.6
 *    lists them as authoritative; following the spec verbatim. Flagged
 *    in the F2 report for human review.
 *
 * Step values are emitted exactly as the spec tables state. Where a value
 * is asymmetric (art-deco preset), it uses the 4-corner `asymmetric` kind.
 * All other presets use `uniform`.
 */

import type {
  CanonicalStepId,
  RadiusPreset,
  RadiusStepValue,
  SystemPresetId,
  TshirtAlias,
} from "./types";

const defaultUniversal = {
  stepCount: 7 as const,
  curveShape: "authored" as const,
  pillValuePx: 9999,
  jitter: 0,
  irregularitySeed: 12345,
};

/** Helper: turn px integers into a uniform step value. */
const px = (n: number): RadiusStepValue => ({ kind: "uniform", px: n });

/** Helper: build a 4-corner asymmetric step value (TL TR BR BL). */
const asym = (
  tl: number,
  tr: number,
  br: number,
  bl: number,
): RadiusStepValue => ({
  kind: "asymmetric",
  corners: [tl, tr, br, bl],
});

/** Default UDS t-shirt map; reused by all design-system presets. */
const UDS_TSHIRT_MAP: Partial<Record<TshirtAlias, CanonicalStepId>> = {
  none: "0",
  sm: "100",
  md: "200",
  lg: "400",
  xl: "500",
  interactive: "200",
  pill: "pill",
};

// --- 3.3.1 UDS default (cold start) ---
const udsDefault: RadiusPreset = {
  id: "uds-default",
  label: "UDS default",
  cornerStyle: "uniform",
  universal: defaultUniversal,
  steps: {
    "0": px(0),
    "100": px(4),
    "200": px(8),
    "300": px(12),
    "400": px(16),
    "500": px(24),
    pill: px(9999),
  },
  tshirtMap: UDS_TSHIRT_MAP,
};

// --- 3.3.2 Material 3 ---
// Frozen literal (was derived from a chassis-presets DSL; collapsed since
// the DSL's output was deterministic — see MEMORY.md chassis-presets note).
// Behavioral note: interactive alias resolves to `pill` (button-anchored M3
// reading from slice 4.17), not the earlier engine compromise `"200"`.
const material3: RadiusPreset = {
  id: "material-3",
  label: "Material 3",
  cornerStyle: "uniform",
  universal: defaultUniversal,
  steps: {
    "0": px(0),
    "100": px(4),
    "200": px(8),
    "300": px(12),
    "400": px(16),
    "500": px(28),
    pill: px(9999),
  },
  tshirtMap: {
    none: "0",
    xs: "100",
    sm: "200",
    md: "300",
    lg: "400",
    xl: "500",
    interactive: "pill",
    pill: "pill",
  },
};

// --- 3.3.3 Apple HIG (continuous corners) ---
const appleHig: RadiusPreset = {
  id: "apple-hig",
  label: "Apple HIG",
  cornerStyle: "continuous",
  universal: { ...defaultUniversal, squircleFactor: 2.5 },
  steps: {
    "0": px(0),
    "100": px(6),
    "200": px(10),
    "300": px(16),
    "400": px(22),
    "500": px(30),
    pill: px(9999),
  },
  tshirtMap: {
    none: "0",
    xs: "100",
    sm: "200",
    md: "300",
    lg: "400",
    xl: "500",
    interactive: "200",
    pill: "pill",
  },
};

// --- 3.3.4 Fluent 2 (Microsoft) ---
const fluent2: RadiusPreset = {
  id: "fluent-2",
  label: "Fluent 2",
  cornerStyle: "uniform",
  universal: defaultUniversal,
  steps: {
    "0": px(0),
    "100": px(2),
    "200": px(4),
    "300": px(6),
    "400": px(8),
    "500": px(12),
    pill: px(9999),
  },
  tshirtMap: {
    none: "0",
    xs: "100",
    sm: "200",
    md: "300",
    lg: "400",
    xl: "500",
    interactive: "200",
    pill: "pill",
  },
};

// --- 3.3.5 Carbon (IBM) ---
const carbon: RadiusPreset = {
  id: "carbon",
  label: "Carbon",
  cornerStyle: "uniform",
  universal: defaultUniversal,
  steps: {
    "0": px(0),
    "100": px(2),
    "200": px(4),
    "300": px(4),
    "400": px(4),
    "500": px(8),
    pill: px(9999),
  },
  tshirtMap: {
    none: "0",
    xs: "100",
    sm: "200",
    md: "300",
    lg: "400",
    xl: "500",
    interactive: "200",
    pill: "pill",
  },
};

// --- 3.3.6 Polaris (Shopify) ---
// Frozen literal (was derived from a chassis-presets DSL; collapsed since
// the DSL's output was deterministic — see MEMORY.md chassis-presets note).
// Source chassis bag carried 9 ref steps (Polaris's 050/150 included); the
// engine's canonical 7-step ladder already dropped the extras.
const polaris: RadiusPreset = {
  id: "polaris",
  label: "Polaris",
  cornerStyle: "uniform",
  universal: defaultUniversal,
  steps: {
    "0": px(0),
    "100": px(4),
    "200": px(8),
    "300": px(12),
    "400": px(16),
    "500": px(20),
    pill: px(9999),
  },
  tshirtMap: {
    none: "0",
    xs: "100",
    sm: "200",
    md: "300",
    lg: "400",
    xl: "500",
    interactive: "200",
    pill: "pill",
  },
};

// --- 3.4.1 Cottagecore-organic ---
const cottagecoreOrganic: RadiusPreset = {
  id: "cottagecore-organic",
  label: "Cottagecore organic",
  cornerStyle: "uniform",
  universal: { ...defaultUniversal, jitter: 0.15 },
  steps: {
    "0": px(0),
    "100": px(6),
    "200": px(12),
    "300": px(20),
    "400": px(28),
    "500": px(40),
    pill: px(9999),
  },
  tshirtMap: {
    none: "0",
    xs: "100",
    sm: "200",
    md: "300",
    lg: "400",
    xl: "500",
    interactive: "200",
    pill: "pill",
  },
};

// --- 3.4.2 Brutalist-zero ---
const brutalistZero: RadiusPreset = {
  id: "brutalist-zero",
  label: "Brutalist zero",
  cornerStyle: "uniform",
  universal: { ...defaultUniversal, pillValuePx: 0 },
  steps: {
    "0": px(0),
    "100": px(0),
    "200": px(0),
    "300": px(0),
    "400": px(0),
    "500": px(0),
    pill: px(0),
  },
  tshirtMap: {
    none: "0",
    xs: "100",
    sm: "200",
    md: "300",
    lg: "400",
    xl: "500",
    interactive: "200",
    pill: "pill",
  },
};

// --- 3.4.3 Pill-heavy pharma ---
// Spec §3.4.3 binds button/chip/input/tag/badge to `pill`. Button + chip
// already resolve to pill through the catalog's default `interactive`
// alias because this preset's tshirtMap rebinds `interactive` to step
// `pill`; tag already binds to `pill` via the catalog default. Only
// `input` (default sm) and `badge` (default md) need an explicit
// role-binding override.
const pillHeavyPharma: RadiusPreset = {
  id: "pill-heavy-pharma",
  label: "Pill-heavy pharma",
  cornerStyle: "uniform",
  universal: defaultUniversal,
  steps: {
    "0": px(0),
    "100": px(8),
    "200": px(16),
    "300": px(24),
    "400": px(32),
    "500": px(48),
    pill: px(9999),
  },
  tshirtMap: {
    none: "0",
    xs: "100",
    sm: "200",
    md: "300",
    lg: "400",
    xl: "500",
    interactive: "pill",
    pill: "pill",
  },
  roleOverrides: {
    input: { kind: "alias", alias: "pill" },
    badge: { kind: "alias", alias: "pill" },
  },
};

// --- 3.4.4 Asymmetric art-deco ---
const asymmetricArtDeco: RadiusPreset = {
  id: "asymmetric-art-deco",
  label: "Asymmetric art-deco",
  cornerStyle: "asymmetric",
  universal: defaultUniversal,
  steps: {
    "0": px(0),
    "100": px(4),
    "200": asym(8, 24, 8, 24),
    "300": px(12),
    "400": asym(12, 32, 12, 32),
    "500": asym(20, 48, 20, 48),
    pill: px(9999),
  },
  tshirtMap: {
    none: "0",
    xs: "100",
    sm: "200",
    md: "300",
    lg: "400",
    xl: "500",
    interactive: "100",
    pill: "pill",
  },
};

/** All 10 preset bundles keyed by id (excludes `custom`). */
export const PRESETS: Record<
  Exclude<SystemPresetId, "custom">,
  RadiusPreset
> = {
  "uds-default": udsDefault,
  "material-3": material3,
  "apple-hig": appleHig,
  "fluent-2": fluent2,
  carbon: carbon,
  polaris: polaris,
  "cottagecore-organic": cottagecoreOrganic,
  "brutalist-zero": brutalistZero,
  "pill-heavy-pharma": pillHeavyPharma,
  "asymmetric-art-deco": asymmetricArtDeco,
};

/** Cold-start preset id per spec §2. */
export const COLD_START_PRESET_ID: SystemPresetId = "uds-default";

/**
 * Retrieve a preset by id. Returns null for `custom` (the sentinel for
 * user-authored values; the UI clones from the most recent preset).
 */
export function getPreset(id: SystemPresetId): RadiusPreset | null {
  if (id === "custom") return null;
  return PRESETS[id];
}
