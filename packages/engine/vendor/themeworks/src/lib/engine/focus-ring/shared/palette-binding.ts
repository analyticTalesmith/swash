/**
 * Palette binding + variant color resolution for focus-ring.
 *
 * The focus-ring tool exposes four variants — focus / danger / success /
 * warning — each binding to a palette slot (or inline custom OKLCH). When a
 * palette is bound, slot bindings resolve to the slot's color. When no
 * palette is bound, each variant falls back to a hard-coded offline default
 * per spec §4 — render-safely, surface clearly.
 *
 * The "fallback if missing" path is loud: callers iterate the binding
 * results to surface degraded-mode chips per spec §4 / §6.4. Diagnostic
 * `source` strings (`slot:<id>` / `slot-missing-fallback` / `offline-default`
 * / `custom`) drive the chip rendering at the UI layer.
 *
 * Sibling reference: `src/lib/engine/shadow-composer/shared/tint-resolver.ts`
 * for the same palette-or-offline pattern.
 *
 * Spec: .claude/docs/planning/tools/focus-ring.md §4, §6.4.
 */

import type { OklchColor } from "../../colorScience";
import type { Palette } from "../../../schemas/palette";
import { findPaletteSlot } from "../../../schemas/palette";
import type { FocusRingColorSource, FocusRingVariantName } from "../types";

/**
 * Offline default per variant per spec §4. Used when no palette is bound OR
 * when the bound palette lacks the requested slot. The hard-coded values
 * are chosen to be passably visible on neutral surfaces; the contrast
 * matrix surfaces failing cells loudly when these defaults don't fit the
 * authored palette.
 */
export const OFFLINE_VARIANT_DEFAULTS: Record<
  FocusRingVariantName,
  OklchColor
> = {
  focus: { l: 0.55, c: 0.15, h: 250 },
  danger: { l: 0.55, c: 0.18, h: 25 },
  success: { l: 0.6, c: 0.16, h: 145 },
  warning: { l: 0.75, c: 0.15, h: 80 },
};

/**
 * Result of resolving a variant's color source against a (possibly absent)
 * palette. The `source` field is a diagnostic string the UI layer reads to
 * decide which chip to display:
 *
 *  - `slot:<id>`               — slot resolved against the bound palette.
 *  - `slot-missing-fallback`   — slot was requested but the palette lacked
 *                                it; offline default served.
 *  - `offline-default`         — no palette bound; offline default served.
 *  - `custom`                  — inline OKLCH override (palette ignored).
 */
export interface ResolvedVariantColor {
  /** Resolved OKLCH color to emit. */
  color: OklchColor;
  /** Diagnostic source string per the file header. */
  source: string;
  /** True iff the resolution had to fall back to an offline default. */
  isFallback: boolean;
  /**
   * The slot id that was requested (for `slot:*` sources). Set even on
   * `slot-missing-fallback` so the UI can surface "palette lacks <slot>".
   */
  requestedSlot?: string;
}

/**
 * Resolve a variant's `ColorSource` to a concrete OKLCH color, given the
 * bound palette (or `undefined` for degraded mode). The variant name drives
 * the offline-default selection on the fallback path.
 */
export function resolveVariantColor(
  variant: FocusRingVariantName,
  source: FocusRingColorSource,
  palette: Palette | undefined,
): ResolvedVariantColor {
  // 1. Custom inline color wins outright. Palette is ignored.
  if (source.kind === "custom") {
    return {
      color: { ...source.color },
      source: "custom",
      isFallback: false,
    };
  }

  // 2. Slot binding. Try the palette first; fall back to offline default if
  //    the palette is absent OR the slot is missing.
  const requestedSlot = source.slot;
  if (palette) {
    const slot = findPaletteSlot(palette, requestedSlot);
    if (slot) {
      return {
        color: { ...slot.color },
        source: `slot:${requestedSlot}`,
        isFallback: false,
        requestedSlot,
      };
    }
    // Slot missing — fall through to offline default with loud diagnostic.
    return {
      color: { ...OFFLINE_VARIANT_DEFAULTS[variant] },
      source: "slot-missing-fallback",
      isFallback: true,
      requestedSlot,
    };
  }

  // 3. No palette bound at all — offline default.
  return {
    color: { ...OFFLINE_VARIANT_DEFAULTS[variant] },
    source: "offline-default",
    isFallback: true,
    requestedSlot,
  };
}

/**
 * Aggregate degraded-mode flag for the UI. True iff EITHER no palette is
 * bound OR any variant ended up on a fallback. Drives the top-of-panel
 * "degraded mode" banner per spec §6.4.
 */
export function isDegradedMode(
  resolutions: ResolvedVariantColor[],
  palette: Palette | undefined,
): boolean {
  if (!palette) return true;
  return resolutions.some((r) => r.isFallback);
}
