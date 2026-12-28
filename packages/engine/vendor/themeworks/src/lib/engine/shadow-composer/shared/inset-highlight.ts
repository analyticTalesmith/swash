/**
 * Inset-highlight — cross-cutting top-edge highlight layer (spec §5.2).
 *
 * The "premium card" 1px catch-light trick — a thin inset shadow at the top
 * of a raised surface simulating reflected light on its top edge. NOT a
 * mechanism; it composes on top of mechanism output.
 *
 * Slot scope: applies to `raised-1`, `raised-2`, `float-1`, `float-2` only.
 * Inset slots return null regardless of strength because a recessed surface
 * doesn't have a top edge to catch light — an inset-highlight on a recessed
 * slot is structurally incoherent. Designers who want a custom highlight on
 * inset slots author it via per-token override.
 *
 * Color: surface lightness +0.05 at C=0, clamped at L=1.0 per spec §4.1.3.
 * Opacity: subtle / standard / heavy → 0.4 / 0.7 / 1.0.
 */

import type { CompiledLayer, InsetHighlightStrength, SlotName } from "../types";
import type { OklchColor } from "../../colorScience";

const STRENGTH_OPACITY: Record<
  Exclude<InsetHighlightStrength, "off">,
  number
> = {
  subtle: 0.4,
  standard: 0.7,
  heavy: 1.0,
};

const RAISED_OR_FLOAT: ReadonlySet<SlotName> = new Set<SlotName>([
  "raised-1",
  "raised-2",
  "float-1",
  "float-2",
]);

export function isInsetHighlightSlot(slot: SlotName): boolean {
  return RAISED_OR_FLOAT.has(slot);
}

/** Surface lightness +0.05 at C=0, clamped at L=1.0. */
export function highlightColor(surface: OklchColor): OklchColor {
  return { l: Math.min(1, surface.l + 0.05), c: 0, h: 0 };
}

/**
 * Build the inset-highlight layer for a slot, or null when not applicable
 * (strength=off OR slot is recessed). Caller appends to slot's layer list
 * after the mechanism's own layers.
 */
export function insetHighlightLayer(
  strength: InsetHighlightStrength,
  surface: OklchColor,
  slot: SlotName,
): CompiledLayer | null {
  if (strength === "off") return null;
  if (!isInsetHighlightSlot(slot)) return null;

  return {
    type: "inset",
    x: 0,
    y: 1,
    blur: 0,
    spread: 0,
    color: highlightColor(surface),
    opacity: STRENGTH_OPACITY[strength],
  };
}
