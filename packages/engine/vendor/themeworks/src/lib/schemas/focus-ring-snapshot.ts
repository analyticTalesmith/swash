/**
 * Zod schema for FocusRingSnapshot — the canonical input to the Focus Ring
 * compile API (HTTP and in-browser).
 *
 * Mirrors the TypeScript types in `lib/engine/focus-ring/types.ts` so a
 * request body can be validated end-to-end before reaching the compiler.
 * The types remain the source of truth for shape; this schema is the
 * runtime contract for `POST /v1/focus-ring/compile` (F7) and any
 * client-side hydration of an externally-supplied snapshot.
 *
 * Per architecture §9.9 (Tier A — locked 2026-05-14), the schema file lives
 * at `src/lib/schemas/<tool>-snapshot.ts`. Per architecture §9.4, the
 * Palette field is REQUIRED for focus-ring at the API boundary; the schema
 * lets palette ride along with the request (consumed by F3+ palette
 * binding).
 *
 * Invariants enforced at parse:
 * - `variants.focus.enabled === true` (refinement) — spec §3.4.
 * - Width ∈ [1, 8], offset ∈ [0, 8] — spec §3.1.
 * - `themeOverrides` required iff `perThemeOverride === 'manual'` (refinement)
 *   — spec §3.4.
 *
 * Spec: .claude/docs/planning/tools/focus-ring.md §3.4 + §10.4.
 */

import { z } from "zod";

import { OklchColorSchema, PaletteSchema } from "./palette";

// ─── Primitive: variant name ───────────────────────────────────────────────

const FocusRingVariantNameSchema = z.enum([
  "focus",
  "danger",
  "success",
  "warning",
]);

// ─── Color source (discriminated union) ─────────────────────────────────────

const FocusRingColorSourceSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("slot"), slot: z.string().min(1) }),
  z.object({ kind: z.literal("custom"), color: OklchColorSchema }),
]);

// ─── Variant config ─────────────────────────────────────────────────────────

const FocusRingVariantConfigSchema = z.object({
  enabled: z.boolean(),
  color: FocusRingColorSourceSchema,
});

// ─── Universal params ───────────────────────────────────────────────────────

const FocusRingUniversalParamsSchema = z.object({
  width: z.number().int().min(1).max(8),
  offset: z.number().int().min(0).max(8),
  rendering: z.enum(["box-shadow", "inset-shadow", "outline-offset"]),
});

// ─── Theme overrides (partial per-variant per-theme map) ────────────────────

const ThemeOverrideMapSchema = z.object({
  focus: FocusRingColorSourceSchema.optional(),
  danger: FocusRingColorSourceSchema.optional(),
  success: FocusRingColorSourceSchema.optional(),
  warning: FocusRingColorSourceSchema.optional(),
});

const FocusRingThemeOverridesSchema = z.object({
  light: ThemeOverrideMapSchema,
  dark: ThemeOverrideMapSchema,
});

// ─── Preset ids ─────────────────────────────────────────────────────────────

const FocusRingPresetSchema = z.enum([
  "strict-wcag-aa",
  "strict-wcag-aaa",
  "material-2dp",
  "material-3dp-expressive",
  "apple-hig",
  "carbon-focus-and-danger",
  "fluent-1dp-with-gap",
  "custom",
]);

// ─── Per-theme override mode ────────────────────────────────────────────────

const FocusRingPerThemeOverrideModeSchema = z.enum(["none", "auto", "manual"]);

// ─── The snapshot ──────────────────────────────────────────────────────────

export const FocusRingSnapshotSchema = z
  .object({
    version: z.literal(1),
    preset: FocusRingPresetSchema,
    universal: FocusRingUniversalParamsSchema,
    variants: z.object({
      focus: FocusRingVariantConfigSchema,
      danger: FocusRingVariantConfigSchema.optional(),
      success: FocusRingVariantConfigSchema.optional(),
      warning: FocusRingVariantConfigSchema.optional(),
    }),
    perThemeOverride: FocusRingPerThemeOverrideModeSchema,
    themeOverrides: FocusRingThemeOverridesSchema.optional(),
  })
  .superRefine((snap, ctx) => {
    // Invariant: focus variant must be enabled (spec §3.4).
    if (!snap.variants.focus.enabled) {
      ctx.addIssue({
        code: "custom",
        path: ["variants", "focus", "enabled"],
        message: "Focus variant must be enabled.",
      });
    }
    // Invariant: themeOverrides required iff perThemeOverride === 'manual'.
    if (snap.perThemeOverride === "manual" && !snap.themeOverrides) {
      ctx.addIssue({
        code: "custom",
        path: ["themeOverrides"],
        message:
          "themeOverrides is required when perThemeOverride is 'manual'.",
      });
    }
  });

export type FocusRingSnapshotInput = z.infer<typeof FocusRingSnapshotSchema>;

// ─── HTTP request body wrapper ──────────────────────────────────────────────

/**
 * The full `POST /v1/focus-ring/compile` request body shape per spec §10.4.
 * Palette is required at the API boundary per architecture §9.4 (Tier A —
 * `required` binding tier).
 */
export const FocusRingCompileRequestSchema = z.object({
  snapshot: FocusRingSnapshotSchema,
  palette: PaletteSchema,
  outputs: z
    .array(
      z.enum([
        "tailwind-v4",
        "css-variables",
        "utility-classes",
        "json",
        "themeworks-handoff",
      ]),
    )
    .optional(),
});

export type FocusRingCompileRequestInput = z.infer<
  typeof FocusRingCompileRequestSchema
>;

// Re-export the variant name schema for callers that need it.
export { FocusRingVariantNameSchema };
