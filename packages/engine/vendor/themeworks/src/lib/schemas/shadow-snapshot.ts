/**
 * Zod schema for ShadowSnapshot — the canonical input to the Shadow compile API.
 *
 * Mirrors the TypeScript types in `lib/engine/shadow-composer/types.ts` so a
 * request body can be validated end-to-end before reaching the compiler. The
 * types remain the source of truth for shape; this schema is the runtime
 * contract for `POST /v1/shadow/compile` and any future client-side hydration
 * of an externally-supplied snapshot.
 *
 * Discriminated `MechanismExtensions` is the chunky bit — every mechanism
 * brings its own ext shape, so we discriminate on `mechanism` to keep the
 * Zod inference exact.
 */

import { z } from "zod";

import { OklchColorSchema, PaletteSchema } from "./palette";

// ─── OKLCH primitive (reused from palette schema) ───────────────────────────
const OklchSchema = OklchColorSchema;

// ─── Universal params ───────────────────────────────────────────────────────

const TintSchema = z.union([
  z.string(),
  z.object({
    kind: z.literal("custom"),
    color: OklchSchema,
  }),
]);

const UniversalParamsSchema = z.object({
  lightAngle: z.number().min(0).max(360),
  intensity: z.number().min(0).max(1),
  surfaceColor: OklchSchema,
  tint: TintSchema,
  depthScale: z.number().min(0).max(5),
  theme: z.enum(["light", "dark"]),
});

// ─── Per-mechanism extensions ───────────────────────────────────────────────

const SoftExtSchema = z.object({
  layered: z.boolean(),
  longShadowStrength: z.number().min(0).max(1),
  extraAmbient: z.number().int().min(0).max(3),
});

const HardExtSchema = z.object({
  offsetPx: z.number(),
  direction: z.enum(["locked", "detached"]),
  detachedAngle: z.number().min(0).max(360).optional(),
  inkColor: OklchSchema,
});

const GlowExtSchema = z.object({
  glowColor: OklchSchema,
  spreadMult: z.number().min(0).max(5),
});

const BlankExtSchema = z.object({}).strict();

const InsetHighlightStrengthSchema = z.enum([
  "off",
  "subtle",
  "standard",
  "heavy",
]);

const GlassExtSchema = z.object({
  insetHighlight: z.enum(["subtle", "standard", "heavy"]),
  backdropHint: z.string(),
  specularStrength: z.number().min(0).max(1),
});

const DualToneExtSchema = z.object({
  insetHighlight: InsetHighlightStrengthSchema,
  pairAsymmetry: z.number().min(-1).max(1),
  lightColor: OklchSchema,
  darkColor: OklchSchema,
});

const SkeuomorphicExtSchema = z.object({
  bevelDepth: z.number().min(0).max(1),
  lightCount: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  edgeHighlight: z.number().min(0).max(1),
  reliefMode: z.enum(["embossed", "inset"]),
  insetHighlight: InsetHighlightStrengthSchema,
});

const ChromaticExtSchema = z.object({
  layerCount: z.union([z.literal(2), z.literal(3), z.literal(4), z.literal(5)]),
  hueRange: z.number().min(-360).max(360),
  baseHue: z.number().min(0).max(360),
  chroma: z.number().min(0).max(0.4),
  softness: z.number().min(0).max(1),
  splay: z.number().min(0).max(1),
  insetHighlight: InsetHighlightStrengthSchema,
  colors: z.array(OklchSchema).min(2).max(5),
});

const MechanismExtensionsSchema = z.discriminatedUnion("mechanism", [
  z.object({ mechanism: z.literal("soft"), ext: SoftExtSchema }),
  z.object({ mechanism: z.literal("hard"), ext: HardExtSchema }),
  z.object({ mechanism: z.literal("glow"), ext: GlowExtSchema }),
  z.object({ mechanism: z.literal("blank"), ext: BlankExtSchema }),
  z.object({ mechanism: z.literal("glass"), ext: GlassExtSchema }),
  z.object({ mechanism: z.literal("dual-tone"), ext: DualToneExtSchema }),
  z.object({
    mechanism: z.literal("skeuomorphic"),
    ext: SkeuomorphicExtSchema,
  }),
  z.object({ mechanism: z.literal("chromatic"), ext: ChromaticExtSchema }),
]);

// ─── Slot overrides ─────────────────────────────────────────────────────────

const CompiledLayerSchema = z.object({
  type: z.enum(["outer", "inset"]),
  x: z.number(),
  y: z.number(),
  blur: z.number().min(0),
  spread: z.number(),
  color: OklchSchema,
  opacity: z.number().min(0).max(1),
});

// Per-slot override map. Each slot name is optional (a slot with no entry
// means "use the system compile path for this slot"). Modeled as a partial
// object rather than `z.record(enum, …)` because z.record in v4 enforces
// every enum key as required, which conflicts with the engine type
// `Partial<Record<SlotName, …>>`.
const OverrideMapSchema = z.object({
  "inset-1": z.array(CompiledLayerSchema).optional(),
  "inset-2": z.array(CompiledLayerSchema).optional(),
  "raised-1": z.array(CompiledLayerSchema).optional(),
  "raised-2": z.array(CompiledLayerSchema).optional(),
  "float-1": z.array(CompiledLayerSchema).optional(),
  "float-2": z.array(CompiledLayerSchema).optional(),
});

const ThemedOverridesSchema = z.object({
  light: OverrideMapSchema,
  dark: OverrideMapSchema,
});

// ─── The snapshot ───────────────────────────────────────────────────────────

const MechanismSchema = z.enum([
  "soft",
  "hard",
  "glow",
  "blank",
  "glass",
  "dual-tone",
  "skeuomorphic",
  "chromatic",
]);

export const ShadowSnapshotSchema = z.object({
  mechanism: MechanismSchema,
  preset: z.string(),
  universal: UniversalParamsSchema,
  extensions: MechanismExtensionsSchema,
  overrides: ThemedOverridesSchema,
  palette: PaletteSchema.optional(),
});

export type ShadowSnapshotInput = z.infer<typeof ShadowSnapshotSchema>;
