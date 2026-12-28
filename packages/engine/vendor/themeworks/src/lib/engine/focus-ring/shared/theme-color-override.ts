/**
 * Per-theme color override resolver for focus-ring.
 *
 * Each variant has a single base color authored once; the tri-state mode
 * decides what the dark-theme ring color should be:
 *
 *   - `none`   — both themes share the base color. No flip.
 *   - `auto`   — the dark theme color is derived from the base via an OKLCH
 *                lightness lift (see resolveAuto). Light theme stays at base.
 *   - `manual` — read `themeOverrides[theme][variant]` if present; otherwise
 *                fall back to `auto` math (NOT `none`) per spec §5.4.
 *
 * The resolver is pure — same inputs always produce the same OKLCH outputs.
 * The caller (compile.ts) is responsible for hex conversion via colorScience.
 *
 * Spec: .claude/docs/planning/tools/focus-ring.md §5, §5.4.
 */

import type { OklchColor } from "../../colorScience";
import { findPaletteSlot } from "../../../schemas/palette";
import type { Palette } from "../../../schemas/palette";
import type {
  FocusRingColorSource,
  FocusRingPerThemeOverrideMode,
  FocusRingThemeOverrides,
  FocusRingVariantName,
} from "../types";
import { OFFLINE_VARIANT_DEFAULTS } from "./palette-binding";

/** Theme axis — v1 is fixed to light / dark (named themes deferred to v2). */
export type FocusRingTheme = "light" | "dark";

/**
 * Auto-mode dark-theme lightness lift per spec §5.2.
 *
 * WHY: OKLCH inversion preserves perceived contrast across themes.
 * Light-theme rings drawn from `primary` slots are typically L ~ 0.5-0.6.
 * On a dark background (L ~ 0.08-0.14) those colors are too dim — the
 * ring disappears against the surface. Lifting L by 0.30 (clamped to
 * 0.85 so we don't paint pure white) re-establishes the contrast band
 * without rotating hue or chroma. Colors already light enough
 * (L >= 0.5) keep their value.
 */
const AUTO_THRESHOLD = 0.5;
const AUTO_BOOST = 0.3;
const AUTO_MAX = 0.85;

/**
 * Apply the auto lightness-flip math for the dark theme. Light theme is the
 * identity — the base color emits as-authored.
 */
export function resolveAuto(
  base: OklchColor,
  theme: FocusRingTheme,
): OklchColor {
  if (theme === "light") return { ...base };
  if (base.l < AUTO_THRESHOLD) {
    return { ...base, l: Math.min(AUTO_MAX, base.l + AUTO_BOOST) };
  }
  return { ...base };
}

/**
 * Resolve a manual override cell to its OKLCH value. Slot bindings resolve
 * against the bound palette; missing palette OR missing slot falls back to
 * the variant's offline default so callers always get a usable color.
 */
function resolveManualCell(
  variant: FocusRingVariantName,
  source: FocusRingColorSource,
  palette: Palette | undefined,
): OklchColor {
  if (source.kind === "custom") return { ...source.color };
  if (palette) {
    const slot = findPaletteSlot(palette, source.slot);
    if (slot) return { ...slot.color };
  }
  return { ...OFFLINE_VARIANT_DEFAULTS[variant] };
}

/**
 * Resolve a (variant, theme) pair to its OKLCH ring color given the mode +
 * the variant's base resolved color. The resolution order per spec §5.4 is:
 *
 *   1. `themeOverrides[theme][variant]` when mode === 'manual' AND cell set.
 *   2. Auto lightness-flip when mode === 'auto' (OR mode === 'manual' with
 *      an empty cell — see spec §5.4: "manual > auto > none").
 *   3. The variant's base color (mode === 'none').
 */
export function resolveThemeColor(
  variant: FocusRingVariantName,
  baseColor: OklchColor,
  mode: FocusRingPerThemeOverrideMode,
  themeOverrides: FocusRingThemeOverrides | undefined,
  theme: FocusRingTheme,
  palette: Palette | undefined,
): OklchColor {
  if (mode === "manual") {
    const override = themeOverrides?.[theme]?.[variant];
    if (override) {
      return resolveManualCell(variant, override, palette);
    }
    // Spec §5.4: manual with an empty cell falls back to auto (NOT none).
    return resolveAuto(baseColor, theme);
  }
  if (mode === "auto") {
    return resolveAuto(baseColor, theme);
  }
  // mode === "none" — both themes share the base color.
  return { ...baseColor };
}
