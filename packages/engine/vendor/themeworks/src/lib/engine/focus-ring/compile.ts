/**
 * Focus Ring engine — compile.
 *
 * F4 (sub-slice 1d) extends F3 with per-theme color override emission per
 * spec §5 + §10.2.4. The tri-state mode (`none` / `auto` / `manual`)
 * controls how the dark-theme ring color is derived; `auto` applies the
 * OKLCH lightness-flip math; `manual` reads explicit theme overrides
 * (falling back to `auto` when a cell is empty per spec §5.4).
 *
 * Emission rules:
 * - `focus.enabled` MUST be true (invariant from spec §3.4 / types.ts).
 *   Every other variant is opt-in via `variants.<name>.enabled`.
 * - Ring color resolves through the palette-binding helper:
 *     - Slot binding + palette bound + slot present -> literal `oklch(...)`.
 *     - Slot binding + palette bound + slot missing -> offline default per
 *       variant; surface `slot-missing-fallback` to the caller via the
 *       returned `resolutions` map (UI surfaces the warning chip).
 *     - Slot binding + no palette bound -> slot-reference baked-in per spec
 *       §6.4 (`var(--tw-<slot>)`) so consumers can ship palette tokens
 *       alongside ring tokens. The contrast matrix uses the offline
 *       default for the math; the emitted token references the slot.
 *     - Inline custom OKLCH -> literal `oklch(...)`.
 * - Width / offset emit as `<n>px` integer strings, shared across variants
 *   per the canonical UDS contract (spec §3.1, §10.2.1). Width/offset are
 *   theme-invariant; only color flips per theme.
 * - Per-theme color tokens emit with `-light` / `-dark` suffixes on the ref
 *   tier (e.g. `ref-focus-ring-color-light` / `ref-focus-ring-color-dark`).
 *   The formatter (F6) wraps these into `:root` / `[data-theme="dark"]`
 *   blocks at emit time. The legacy non-suffixed `ref-<variant>-ring-color`
 *   key remains and aliases the light value for backward compatibility.
 * - Semantic tier mirrors ref via `var(--tw-ref-<variant>-ring-*)`
 *   references so consumers can override at the ref tier per UDS §14.4.
 *
 * Token map key conventions (architecture §9.1 + spec §10.2):
 * - Keys omit the project `tw-` prefix (e.g. `ref-focus-ring-width`).
 * - Values that ARE references include the full `--tw-` CSS variable name
 *   inside `var(...)`.
 * - The formatter (F6) prepends `--tw-` when emitting actual CSS lines.
 *
 * Spec: .claude/docs/planning/tools/focus-ring.md §3, §4, §5, §6.4, §10.2.
 */

import type { OklchColor } from "../colorScience";
import type { Palette } from "../../schemas/palette";
import {
  isDegradedMode,
  resolveVariantColor,
  type ResolvedVariantColor,
} from "./shared/palette-binding";
import {
  resolveThemeColor,
  type FocusRingTheme,
} from "./shared/theme-color-override";
import { emitThemeColorValue } from "./shared/token-emit";
import type {
  CompiledFocusRingOutput,
  FocusRingSnapshot,
  FocusRingThemeOverrides,
  FocusRingVariantConfig,
  FocusRingVariantName,
} from "./types";

/** Variant emission order — preserves a stable token-map iteration order. */
const VARIANT_ORDER: readonly FocusRingVariantName[] = [
  "focus",
  "danger",
  "success",
  "warning",
] as const;

/**
 * Optional palette argument for `compile()`. When omitted the compiler runs
 * in degraded-mode per spec §6.4 — slot bindings emit `var(--tw-<slot>)`
 * (so consumers can ship palette tokens alongside) and the diagnostic
 * `resolutions` map flags every binding as `offline-default`.
 *
 * F7 (API endpoint) makes palette REQUIRED at the HTTP boundary per
 * architecture §9.4; the engine itself stays palette-optional so the web UI
 * can compile preview output while the user picks a palette.
 */
export interface FocusRingCompileOptions {
  palette?: Palette;
}

/**
 * Per-variant per-theme resolved OKLCH colors. Populated for every enabled
 * variant regardless of mode — `none` mode emits identical light/dark
 * values; `auto` derives dark via lightness-flip; `manual` reads explicit
 * overrides (with auto fallback). Consumers (contrast matrix in F5) read
 * these to build the surface × theme × variant grid.
 */
export type FocusRingThemeColorMap = Partial<
  Record<FocusRingVariantName, Record<FocusRingTheme, OklchColor>>
>;

/**
 * Extended output returned by `compile()`. Adds per-variant resolution
 * diagnostics + a top-level degraded-mode flag the UI layer uses to render
 * the offline / fallback chips per spec §4 / §6.4. The token maps remain
 * the primary product; the diagnostic fields are pure metadata.
 */
export interface CompiledFocusRingOutputV3 extends CompiledFocusRingOutput {
  /** Per-variant color-resolution diagnostics. Keyed by variant name. */
  resolutions: Partial<Record<FocusRingVariantName, ResolvedVariantColor>>;
  /**
   * Per-variant, per-theme resolved OKLCH colors. Drives the per-theme token
   * emission AND the F5 contrast matrix (one source of truth — no
   * recompute). See `FocusRingThemeColorMap`.
   */
  themeColors: FocusRingThemeColorMap;
  /**
   * True iff EITHER no palette was bound OR any variant fell back to its
   * offline default. The UI surfaces a single banner reading this flag.
   */
  degradedMode: boolean;
}

/** Per-variant emission context — captures everything the helpers need. */
interface VariantEmissionContext {
  variant: FocusRingVariantName;
  config: FocusRingVariantConfig;
  width: number;
  offset: number;
  palette: Palette | undefined;
  themeOverrides: FocusRingThemeOverrides | undefined;
  perThemeOverride: FocusRingSnapshot["perThemeOverride"];
}

/** Build the {ref,sem} token triple for one enabled variant. */
function emitVariantTokens(
  ctx: VariantEmissionContext,
  refTokens: Record<string, string>,
  semTokens: Record<string, string>,
): {
  resolution: ResolvedVariantColor;
  themeColors: Record<FocusRingTheme, OklchColor>;
} {
  const {
    variant,
    config,
    width,
    offset,
    palette,
    themeOverrides,
    perThemeOverride,
  } = ctx;

  // Resolve the BASE color through the palette-binding helper. The diagnostic
  // flows back to the caller so the UI can surface chips. The base color
  // feeds the per-theme resolver below.
  const resolution = resolveVariantColor(variant, config.color, palette);

  // Resolve per-theme colors. `none` shares the base; `auto` flips lightness
  // for dark; `manual` reads overrides (with auto fallback for empty cells).
  const themeColors: Record<FocusRingTheme, OklchColor> = {
    light: resolveThemeColor(
      variant,
      resolution.color,
      perThemeOverride,
      themeOverrides,
      "light",
      palette,
    ),
    dark: resolveThemeColor(
      variant,
      resolution.color,
      perThemeOverride,
      themeOverrides,
      "dark",
      palette,
    ),
  };

  // Spec §10.2 — width / offset shared across variants but emitted per
  // variant for output symmetry so designers hand-editing the export can
  // wire each variant's geometry to a different value if they want. They
  // are theme-invariant per the UDS contract.
  refTokens[`ref-${variant}-ring-width`] = `${width}px`;
  refTokens[`ref-${variant}-ring-offset`] = `${offset}px`;

  // Light/dark color tokens — the per-theme emission per spec §10.2.4.
  // The formatter wraps these in `:root` / `[data-theme="dark"]` blocks.
  refTokens[`ref-${variant}-ring-color-light`] = emitThemeColorValue(
    config.color,
    themeColors.light,
    resolution.color,
    "light",
    perThemeOverride,
    themeOverrides,
    palette,
    variant,
  );
  refTokens[`ref-${variant}-ring-color-dark`] = emitThemeColorValue(
    config.color,
    themeColors.dark,
    resolution.color,
    "dark",
    perThemeOverride,
    themeOverrides,
    palette,
    variant,
  );
  // Legacy non-suffixed key — aliases the light color for backward compat
  // with F2/F3 consumers that haven't switched to the suffixed keys yet.
  refTokens[`ref-${variant}-ring-color`] =
    refTokens[`ref-${variant}-ring-color-light`];

  semTokens[`sem-${variant}-ring-width`] =
    `var(--tw-ref-${variant}-ring-width)`;
  semTokens[`sem-${variant}-ring-offset`] =
    `var(--tw-ref-${variant}-ring-offset)`;
  semTokens[`sem-${variant}-ring-color`] =
    `var(--tw-ref-${variant}-ring-color)`;

  return { resolution, themeColors };
}

/**
 * Compile a `FocusRingSnapshot` to its token maps + variant resolution
 * diagnostics. Palette is optional — degraded-mode emits slot references
 * with offline-default contrast math (spec §6.4).
 */
export function compile(
  snapshot: FocusRingSnapshot,
  options: FocusRingCompileOptions = {},
): CompiledFocusRingOutputV3 {
  // Invariant: focus variant is required and must be enabled.
  if (!snapshot.variants.focus.enabled) {
    throw new Error(
      "FocusRingSnapshot invariant violated: variants.focus.enabled must be true.",
    );
  }

  const { width, offset } = snapshot.universal;
  const { palette } = options;

  const refTokens: Record<string, string> = {};
  const semTokens: Record<string, string> = {};
  const resolutions: Partial<
    Record<FocusRingVariantName, ResolvedVariantColor>
  > = {};
  const themeColors: FocusRingThemeColorMap = {};

  for (const variant of VARIANT_ORDER) {
    const config = snapshot.variants[variant];
    // `focus` is always present; the others are optional + may be disabled.
    if (!config || !config.enabled) continue;
    const { resolution, themeColors: variantThemeColors } = emitVariantTokens(
      {
        variant,
        config,
        width,
        offset,
        palette,
        themeOverrides: snapshot.themeOverrides,
        perThemeOverride: snapshot.perThemeOverride,
      },
      refTokens,
      semTokens,
    );
    resolutions[variant] = resolution;
    themeColors[variant] = variantThemeColors;
  }

  const degradedMode = isDegradedMode(
    Object.values(resolutions) as ResolvedVariantColor[],
    palette,
  );

  return {
    refTokens,
    semTokens,
    compTokens: {},
    resolutions,
    themeColors,
    degradedMode,
  };
}
