/**
 * Per-theme color token emission helpers for focus-ring.
 *
 * The emission rule is non-trivial because of the interaction between
 * palette binding (slot-ref vs literal OKLCH) and per-theme override mode
 * (none / auto / manual). This module isolates the decision into pure
 * helpers so `compile.ts` stays focused on orchestration.
 *
 * Emission decision (per (variant, theme) pair):
 *
 *  - Custom inline color   → literal OKLCH (theme-resolved value).
 *  - Manual override cell  → emit override's natural form (literal if
 *                            custom; slot-ref if slot AND no palette;
 *                            literal otherwise).
 *  - Theme color diverges  → literal OKLCH (auto-flip dark, manual fallback
 *                            to auto on dark, etc).
 *  - Otherwise             → slot-ref when no palette bound (spec §6.4),
 *                            literal OKLCH when palette is bound.
 *
 * Spec: .claude/docs/planning/tools/focus-ring.md §5.4, §6.4, §10.2.4.
 */

import { formatOklchCss, type OklchColor } from "../../colorScience";
import type { Palette } from "../../../schemas/palette";
import type {
  FocusRingColorSource,
  FocusRingPerThemeOverrideMode,
  FocusRingThemeOverrides,
  FocusRingVariantName,
} from "../types";
import type { FocusRingTheme } from "./theme-color-override";

/**
 * Decide what to emit for a per-theme ref `*-ring-color-<theme>` token.
 * See file header for the full decision table.
 */
export function emitThemeColorValue(
  source: FocusRingColorSource,
  themeColor: OklchColor,
  baseColor: OklchColor,
  theme: FocusRingTheme,
  mode: FocusRingPerThemeOverrideMode,
  themeOverrides: FocusRingThemeOverrides | undefined,
  palette: Palette | undefined,
  variant: FocusRingVariantName,
): string {
  // Custom inline color -> literal OKLCH always (theme-resolved value).
  if (source.kind === "custom") {
    return formatOklchCss(themeColor);
  }

  // Explicit manual override cell — emit the override's natural form.
  const manualCell =
    mode === "manual" ? themeOverrides?.[theme]?.[variant] : undefined;
  if (manualCell) {
    if (manualCell.kind === "custom") return formatOklchCss(themeColor);
    if (!palette) return `var(--tw-${manualCell.slot})`;
    return formatOklchCss(themeColor);
  }

  // For modes that potentially diverge from the base (auto / manual-fallback),
  // we check whether the theme color actually differs from the base. If it
  // does NOT (e.g. auto + already-light base = no flip), the slot ref still
  // represents the value correctly and we keep it for degraded-mode round-trip
  // friendliness.
  if (!sameOklch(themeColor, baseColor)) {
    return formatOklchCss(themeColor);
  }

  // Falls through to the F3 (1c) spec §6.4 slot-or-literal logic.
  if (!palette) return `var(--tw-${source.slot})`;
  return formatOklchCss(themeColor);
}

/** ε-equal OKLCH compare. Same thresholds as PaletteSlotPicker. */
function sameOklch(a: OklchColor, b: OklchColor): boolean {
  return (
    Math.abs(a.l - b.l) < 1e-6 &&
    Math.abs(a.c - b.c) < 1e-6 &&
    Math.abs(a.h - b.h) < 1e-3
  );
}
