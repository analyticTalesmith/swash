/**
 * Wire schemas for the S2 utility tools (relocated from
 * functions/src/api/ramp/schemas.ts + contrast/check.ts in P7d), plus
 * ToolInputError — the typed carrier for handler-level validation
 * failures (mapped to `validation_error` tool errors by tools.ts).
 *
 * compile_system's schema is NOT here — it stays shared at
 * src/lib/schemas/compile-system.ts (web app + mcp both consume it).
 */

import { z } from "zod";

import {
  ContrastInputSchema,
  ContrastTargetSchema,
} from "../../src/lib/schemas/contrast-input";

/** Handler-level validation failure (e.g. unparseable color input). */
export class ToolInputError extends Error {
  constructor(public readonly issues: Array<Record<string, unknown>>) {
    super("validation_error");
  }
}

/** Zod issues are JSON-safe records on the wire. */
export function zodIssues(
  issues: readonly z.core.$ZodIssue[],
): Array<Record<string, unknown>> {
  return issues.map((i) => ({ ...i }));
}

// ── list_encodings ──────────────────────────────────────────────────

/**
 * All-optional discovery params. Absent `query` ⇒ the full id-sorted catalog.
 * Present ⇒ a ranked shortlist.
 */
export const ListEncodingsRequestSchema = z.object({
  query: z.string().min(1).max(300).optional(),
  limit: z.number().int().min(1).max(50).optional(),
});
export type ListEncodingsRequest = z.infer<typeof ListEncodingsRequestSchema>;

// ── design (dispatch tool) ──────────────────────────────────────────

/**
 * All-optional dispatch params. `query` ⇒ discover matching design tools;
 * `tool` (+ `params`) ⇒ invoke one. `params` is passthrough — its real shape
 * is the tool's own schema, fetched via discover, NOT carried in standing
 * context (the whole point). Per-tool validation happens at invoke.
 */
export const DesignRequestSchema = z.object({
  query: z.string().min(1).max(300).optional(),
  tool: z.string().min(1).max(60).optional(),
  params: z.unknown().optional(),
});
export type DesignRequest = z.infer<typeof DesignRequestSchema>;

// ── check_contrast ──────────────────────────────────────────────────

export const ContrastCheckRequestSchema = ContrastInputSchema.extend({
  fix: z.enum(["bg", "fg"]).optional(),
  fixTarget: ContrastTargetSchema.optional(),
});
export type ContrastCheckRequest = z.infer<typeof ContrastCheckRequestSchema>;

// ── resolve_color ───────────────────────────────────────────────────

export const ResolveRequestSchema = z.object({
  input: z.string().min(1).max(200),
});
export type ResolveRequest = z.infer<typeof ResolveRequestSchema>;

// ── generate_ramp ───────────────────────────────────────────────────

const OklchSchema = z.object({
  l: z.number().min(0).max(1),
  c: z.number().min(0).max(0.5),
  h: z.number().min(0).max(360),
});

const StopSchema = z.union([
  z.literal(50),
  z.literal(100),
  z.literal(200),
  z.literal(300),
  z.literal(400),
  z.literal(500),
  z.literal(600),
  z.literal(700),
  z.literal(800),
  z.literal(900),
  z.literal(950),
]);

const AnchorSchema = z.union([z.literal("auto"), StopSchema]);

// Per-axis curve bounds — same rationale as the original ramp schemas:
// L nodes are lightness [0,1]; H nodes are ±180° offsets so monotone-cubic
// interpolation never wraps the long way; S nodes are chroma multipliers.
const LCurveNodesSchema = z.array(z.number().finite().min(0).max(1)).length(11);
const HCurveNodesSchema = z
  .array(z.number().finite().min(-180).max(180))
  .length(11);
const SCurveNodesSchema = z.array(z.number().finite().min(0).max(4)).length(11);

const CurvesSchema = z.object({
  L: LCurveNodesSchema,
  H: HCurveNodesSchema,
  S: SCurveNodesSchema,
});

export const FormatSpecSchema = z.object({
  format: z.enum(["tailwind-v4", "tailwind-v3", "css-variables", "json"]),
  space: z.enum(["oklch", "hex", "rgb", "hsl", "p3"]),
  prefix: z.string().max(40).default(""),
  name: z
    .string()
    .min(1)
    .max(60)
    .regex(/^[a-z][a-z0-9-]*$/, "Name must be a CSS-safe slug"),
});

export const GenerateRequestSchema = z.object({
  oklch: OklchSchema,
  anchorStop: AnchorSchema,
  curve: CurvesSchema,
  stopList: z.union([z.literal(11), z.literal(19)]),
  saturationMode: z
    .enum(["gamut-target", "input-multiplier"])
    .default("gamut-target"),
  outputs: z
    .object({
      colors: z.boolean().optional(),
      formats: z.array(FormatSpecSchema).max(8).optional(),
    })
    .optional(),
});
export type GenerateRequest = z.infer<typeof GenerateRequestSchema>;
