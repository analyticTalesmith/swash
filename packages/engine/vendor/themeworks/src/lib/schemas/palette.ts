/**
 * Inter-tool Palette JSON contract.
 *
 * This is the wire format every tool — UI and API — accepts as a palette.
 * Tool 1 (`/tools/palette`) emits it as one of its export formats; downstream
 * tools (shadow, ramp, type-scale) consume it via paste / URL / request body.
 *
 * Distinct from `PaletteState` (in `lib/engine/palette/types.ts`) which is
 * the LIVE EDITOR state with modifier flags, harmony rules, and per-slot
 * state machine. This is a frozen snapshot suitable for consumption: just
 * the resolved colors plus enough metadata for consumers to group them.
 *
 * Schema is versioned so future shape changes can migrate cleanly.
 */

import { z } from "zod";

// ─── Primitive ──────────────────────────────────────────────────────────────

export const OklchColorSchema = z.object({
  l: z.number(),
  c: z.number(),
  h: z.number(),
});

export type OklchColorJson = z.infer<typeof OklchColorSchema>;

// ─── Slot group ─────────────────────────────────────────────────────────────

export const PaletteSlotGroup = z.enum(["brand", "semantic", "neutral"]);
export type PaletteSlotGroup = z.infer<typeof PaletteSlotGroup>;

// ─── One slot ───────────────────────────────────────────────────────────────

export const PaletteSlotSchema = z.object({
  /**
   * Stable slot identifier. Well-known kinds use their kind name verbatim
   * (`"primary"`, `"warning"`); custom semantics use `"custom-<n>"`. This is
   * the value referenced from downstream tools (e.g., a shadow snapshot's
   * `tint: "primary"` resolves against this id).
   */
  id: z.string().min(1),
  /** User-facing display name. May be edited freely; downstream consumers should reference `id`, not `label`. */
  label: z.string(),
  /** OKLCH color (perceptual). Same shape used everywhere. */
  color: OklchColorSchema,
  /** Slot group — used for UI grouping in consumer dropdowns. */
  group: PaletteSlotGroup,
  /**
   * Canonical role kind (matches `SlotKind` in the palette engine). Optional
   * because external palettes may not classify; consumers fall back to
   * `group` when absent.
   */
  kind: z.string().optional(),
});

export type PaletteSlot = z.infer<typeof PaletteSlotSchema>;

// ─── The palette ────────────────────────────────────────────────────────────

export const PaletteSchema = z.object({
  /** Schema version — bump on breaking shape changes. */
  version: z.literal(1),
  /** Optional human-readable palette name (e.g., "ACME brand v3"). */
  name: z.string().optional(),
  /**
   * Slot list. Order is canonical for display (brand → semantic → neutral)
   * but consumers must look up by `id`, not by index.
   */
  slots: z.array(PaletteSlotSchema).min(1),
});

export type Palette = z.infer<typeof PaletteSchema>;

// ─── Helpers ────────────────────────────────────────────────────────────────

/**
 * Find a slot by id. Returns undefined for unknown ids. Case-sensitive — the
 * id is the canonical reference, not a label.
 */
export function findPaletteSlot(
  palette: Palette,
  id: string,
): PaletteSlot | undefined {
  return palette.slots.find((s) => s.id === id);
}

/**
 * Parse a JSON string into a Palette, throwing a typed Zod error on failure.
 * Used by the import flow and the URL codec; both surface the validation
 * message to the user.
 */
export function parsePaletteJson(raw: string): Palette {
  const parsed = JSON.parse(raw);
  return PaletteSchema.parse(parsed);
}
