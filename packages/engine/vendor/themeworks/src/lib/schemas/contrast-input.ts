/**
 * Shared input schema for the Contrast tool (tool state + the MCP `design`
 * contrast verifier).
 *
 * Versioned (`v: 1`); decoders bail on version mismatch.
 *
 * bg / fg are any CSS color string accepted by culori.parse — hex, rgb(),
 * oklch(), named colors. Storage layer doesn't normalize; that's the engine's
 * job at evaluation time.
 *
 * palette is optional. When present, the receiver may surface SlotPicker
 * chips bound to this palette; when absent, the tool runs in standalone mode.
 */

import { z } from "zod";

import { PaletteSchema } from "./palette";

export const ContrastTargetSchema = z.enum([
  "wcag-3",
  "wcag-4.5",
  "wcag-7",
  "apca-45",
  "apca-60",
  "apca-75",
  "apca-90",
]);
// Single canonical name across FE state hook + schema layer.
// useContrastState.ts re-exports this from here in Step 5 (below).
export type ContrastTarget = z.infer<typeof ContrastTargetSchema>;

export const ContrastInputSchema = z.object({
  v: z.literal(1),
  bg: z.string().min(1),
  fg: z.string().min(1),
  target: ContrastTargetSchema.default("wcag-4.5"),
  palette: PaletteSchema.optional(),
});
export type ContrastInput = z.infer<typeof ContrastInputSchema>;
