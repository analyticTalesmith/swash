/**
 * Tint resolution + shadow color mixing.
 *
 * The universal `tint` parameter is a slot reference string. Resolution maps
 * the string to a concrete OKLCH base color in three tiers:
 *
 *   1. Custom inline — `{ kind: "custom", color }` short-circuits to the
 *      inline color, ignoring any palette.
 *   2. Palette lookup — when `palette` is provided, the role string is
 *      matched against `palette.slots[id]`. This is the API-aligned path:
 *      caller passes the palette inline with the request, role names refer
 *      to its slots.
 *   3. Tonal fallback — `"neutral" / "warm" / "cool"` are palette-independent
 *      tonal shifts; always resolve from `TONAL_DEFAULTS`.
 *   4. Legacy brand fallback — `"primary" / "accent"` keep working without a
 *      palette by resolving from `LEGACY_BRAND_DEFAULTS`. Lets pre-palette
 *      snapshots render sensibly; once a palette is bound, the palette wins.
 *
 * `mixShadowColor` blends pure black toward the resolved tint by an amount
 * scaled by intensity, so shadows always read as shadows rather than glows.
 */

import type { OklchColor } from "../../colorScience";
import type { Palette } from "../../../schemas/palette";
import { findPaletteSlot } from "../../../schemas/palette";
import type { Tint, TonalRole } from "../types";

const PURE_BLACK: OklchColor = { l: 0, c: 0, h: 0 };

/**
 * Tonal roles — palette-independent. These are not "brand-bound" — they're
 * shifts in temperature and provide consistent fallback behavior regardless
 * of which palette (if any) is imported.
 */
const TONAL_DEFAULTS: Record<TonalRole, OklchColor> = {
  neutral: PURE_BLACK,
  warm: { l: 0.5, c: 0.1, h: 50 },
  cool: { l: 0.5, c: 0.1, h: 240 },
};

/**
 * Legacy brand-role fallbacks. Used when a snapshot references "primary" /
 * "accent" but no palette is bound. Once a palette ships, these are
 * dominated by the palette lookup.
 */
const LEGACY_BRAND_DEFAULTS: Record<string, OklchColor> = {
  primary: { l: 0.5, c: 0.15, h: 30 }, // warm orange-red stand-in
  accent: { l: 0.6, c: 0.15, h: 220 }, // cyan stand-in
};

/**
 * Public access to the offline default map, kept for back-compat with prior
 * direct imports. Combines tonal + legacy brand roles.
 */
export const OFFLINE_TINT_DEFAULTS: Record<string, OklchColor> = {
  ...TONAL_DEFAULTS,
  ...LEGACY_BRAND_DEFAULTS,
};

/**
 * Resolve a tint to an OKLCH base color, with an optional bound palette.
 * Resolution order is documented in the file header.
 */
export function resolveTint(tint: Tint, palette?: Palette): OklchColor {
  // 1. Custom inline wins outright.
  if (typeof tint !== "string") {
    return tint.color;
  }

  // 2. Palette lookup — palette wins over any offline default.
  if (palette) {
    const slot = findPaletteSlot(palette, tint);
    if (slot) return slot.color;
  }

  // 3. Tonal fallback.
  if (tint in TONAL_DEFAULTS) {
    return TONAL_DEFAULTS[tint as TonalRole];
  }

  // 4. Legacy brand fallback.
  if (tint in LEGACY_BRAND_DEFAULTS) {
    return LEGACY_BRAND_DEFAULTS[tint];
  }

  // Unknown role string + no palette → silent neutral. Surface this as a
  // dev-time warning rather than throwing, so an out-of-date snapshot or a
  // palette/snapshot mismatch doesn't crash a render.
  if (typeof console !== "undefined" && typeof console.warn === "function") {
    console.warn(
      `[shadow-composer] Tint role "${tint}" not found in palette or defaults; falling back to neutral.`,
    );
  }
  return PURE_BLACK;
}

/**
 * Mix pure black toward the resolved tint by `0.30 + 0.30 × intensity`,
 * producing the shadow's base color. Neutral / achromatic tints short-circuit
 * to pure black (no chroma to carry through).
 *
 * Linear component-wise blend in OKLCH. Hue is taken from the tint when it
 * has nonzero chroma — black has no meaningful hue to interpolate against.
 */
export function mixShadowColor(
  tint: Tint,
  intensity: number,
  palette?: Palette,
): OklchColor {
  const target = resolveTint(tint, palette);
  if (target.c < 1e-6) return { ...PURE_BLACK };
  const t = 0.3 + 0.3 * intensity;
  return {
    l: target.l * t,
    c: target.c * t,
    h: target.h,
  };
}
