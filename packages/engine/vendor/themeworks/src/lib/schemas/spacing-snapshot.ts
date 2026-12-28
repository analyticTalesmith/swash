/**
 * Zod schema for SpacingSnapshot — the wire-contract input to the spacing
 * compile API (mirrors `src/lib/engine/spacing/types.ts`). Authored so the
 * `design` MCP tool can validate spacing params; `z.infer` is checked
 * assignable to the engine's `SpacingSnapshot` at the registry (makeEntry).
 *
 * The per-step maps are `Partial<Record<CanonicalSpacingStepId, …>>`, so they
 * use `z.partialRecord` — plain `z.record(enum, …)` would infer every key as
 * required in Zod v4 and mismatch the engine type.
 */

import { z } from "zod";

const SpacingSystemSchema = z.enum([
  "tailwind-default",
  "material-3",
  "apple-hig",
  "carbon",
  "fluent-2",
  "custom",
]);

const SpacingDensitySchema = z.enum(["comfortable", "cozy", "compact"]);

const SpacingCurveShapeSchema = z.enum(["linear", "geometric", "authored"]);

const SpacingStepCountSchema = z.union([
  z.literal(11),
  z.literal(17),
  z.literal(25),
]);

const CanonicalSpacingStepIdSchema = z.enum([
  "0",
  "50",
  "100",
  "200",
  "300",
  "400",
  "500",
  "600",
  "700",
  "800",
  "900",
  "1000",
  "1100",
  "1200",
  "1300",
  "1400",
  "1600",
]);

const SpacingUniversalParamsSchema = z.object({
  baselineUnit: z.number(),
  curveShape: SpacingCurveShapeSchema,
  stepCount: SpacingStepCountSchema,
  geometricRatio: z.number().optional(),
  fluidViewportMin: z.number().optional(),
  fluidViewportMax: z.number().optional(),
});

const SpacingFluidAnchorsSchema = z.object({
  min: z.number(),
  max: z.number(),
});

const SpacingFluidScaleSchema = z.object({
  enabled: z.partialRecord(CanonicalSpacingStepIdSchema, z.boolean()),
  anchors: z
    .partialRecord(CanonicalSpacingStepIdSchema, SpacingFluidAnchorsSchema)
    .optional(),
});

export const SpacingSnapshotSchema = z.object({
  version: z.literal(1),
  system: SpacingSystemSchema,
  density: SpacingDensitySchema.optional(),
  universal: SpacingUniversalParamsSchema,
  fluid: SpacingFluidScaleSchema.optional(),
});

export type SpacingSnapshotInput = z.infer<typeof SpacingSnapshotSchema>;
