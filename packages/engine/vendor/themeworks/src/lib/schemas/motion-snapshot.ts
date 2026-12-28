/**
 * Zod schema for MotionSnapshot — wire format for
 * POST /v1/motion/compile, plus a client-side hydration path (e.g. URL
 * round-trip).
 *
 * Mirrors src/lib/engine/motion/types.ts. Types remain the source of truth
 * for shape; this schema is the runtime contract.
 *
 * Spec: .claude/docs/planning/tools/motion.md section 9.1.
 * Architecture: tools-architecture.md section 9.9 (file name -snapshot.ts).
 */

import { z } from "zod";

// ─── Primitives ─────────────────────────────────────────────────────────────

/**
 * Cubic-bezier handles. x in [0, 1] (CSS contract); y soft-clamped to
 * [-2, 2] per spec section 9.1 — outside that range is 400. Overshoot
 * (y > 1) and undershoot (y < 0) are permitted within the soft band.
 */
const BezierCurveSchema = z.object({
  x1: z.number().min(0).max(1),
  y1: z.number().min(-2).max(2),
  x2: z.number().min(0).max(1),
  y2: z.number().min(-2).max(2),
});

// ─── Reference token name enums (spec section 3.4) ──────────────────────────

const RefDurationTokenSchema = z.enum([
  "ref-duration-instant",
  "ref-duration-quick",
  "ref-duration-moderate",
  "ref-duration-slow",
  "ref-duration-deliberate",
  "ref-duration-patient",
]);

const RefEaseTokenSchema = z.enum([
  "ref-ease-standard",
  "ref-ease-entrance",
  "ref-ease-exit",
  "ref-ease-expressive-standard",
  "ref-ease-expressive-entrance",
  "ref-ease-expressive-exit",
  "ref-ease-expressive-overshoot",
]);

// ─── Snapshot subtrees ──────────────────────────────────────────────────────

const DurationMapSchema = z
  .object({
    instant: z.number().int().min(0),
    quick: z.number().int().min(0),
    moderate: z.number().int().min(0),
    slow: z.number().int().min(0),
    deliberate: z.number().int().min(0),
    patient: z.number().int().min(0),
  })
  .refine((d) => d.instant === 0, {
    message: "durations.instant must be 0 (identity / no-op step).",
    path: ["instant"],
  });

const ProductiveTrackSchema = z.object({
  standard: BezierCurveSchema,
  entrance: BezierCurveSchema,
  exit: BezierCurveSchema,
});

const ExpressiveTrackSchema = z
  .object({
    enabled: z.boolean(),
    standard: BezierCurveSchema.nullable(),
    entrance: BezierCurveSchema.nullable(),
    exit: BezierCurveSchema.nullable(),
    overshoot: BezierCurveSchema.nullable(),
  })
  .refine(
    (t) => {
      if (t.enabled) return true;
      // Disabled: every curve must be null.
      return (
        t.standard === null &&
        t.entrance === null &&
        t.exit === null &&
        t.overshoot === null
      );
    },
    {
      message:
        "easings.expressive: disabled tracks must have null for every curve.",
    },
  );

const EasingsConfigSchema = z.object({
  productive: ProductiveTrackSchema,
  expressive: ExpressiveTrackSchema,
});

const SemanticMotionMapSchema = z.object({
  state: RefDurationTokenSchema,
  fade: RefDurationTokenSchema,
  expand: RefDurationTokenSchema,
  enter: RefDurationTokenSchema,
  exit: RefDurationTokenSchema,
  choreographed: RefDurationTokenSchema,
});

const SemanticEaseMapSchema = z.object({
  default: RefEaseTokenSchema,
  enter: RefEaseTokenSchema,
  leave: RefEaseTokenSchema,
  expressive: RefEaseTokenSchema,
});

const SemanticConfigSchema = z.object({
  motion: SemanticMotionMapSchema,
  ease: SemanticEaseMapSchema,
});

const ReducedMotionPolicySchema = z.enum([
  "zero",
  "minimal",
  "preserve-easings",
]);

const ReducedMotionConfigSchema = z
  .object({
    policy: ReducedMotionPolicySchema,
    durationOverride: z.number().int().min(0).default(10),
  })
  .refine(
    (r) =>
      // durationOverride is only honored under "minimal"; reject explicit
      // non-default values under other policies (spec section 9.1 validation).
      r.policy === "minimal" || r.durationOverride === 10,
    {
      message:
        'reducedMotion.durationOverride is only valid when policy = "minimal".',
      path: ["durationOverride"],
    },
  );

const MotionPresetSchema = z.enum([
  "material-3",
  "apple-hig",
  "fluent-2",
  "carbon",
  "minimal-motion",
  "custom",
]);

// ─── Snapshot ───────────────────────────────────────────────────────────────

export const MotionSnapshotSchema = z
  .object({
    version: z.literal(1),
    preset: MotionPresetSchema,
    prefix: z.string().min(1).default("tw"),
    durations: DurationMapSchema,
    easings: EasingsConfigSchema,
    semantic: SemanticConfigSchema,
    reducedMotion: ReducedMotionConfigSchema,
  })
  .superRefine((snap, ctx) => {
    // sem-ease references that point at expressive tokens are only valid when
    // the expressive track is enabled. The compiler has a graceful fallback
    // (spec section 3.4.2), but at the API layer we still surface this as an
    // explicit error so consumers get a 400, not silent rewiring.
    const expressiveEnabled = snap.easings.expressive.enabled;
    if (!expressiveEnabled) {
      const easeRoles = ["default", "enter", "leave", "expressive"] as const;
      for (const role of easeRoles) {
        const tok = snap.semantic.ease[role];
        if (tok.startsWith("ref-ease-expressive-")) {
          // semantic.ease.expressive is the only role allowed to point at an
          // expressive ref when the track is off — the compiler will fall it
          // back to ref-ease-standard. Other roles get a 400.
          if (role === "expressive") continue;
          ctx.addIssue({
            code: "custom",
            path: ["semantic", "ease", role],
            message:
              "Semantic ease points at " +
              tok +
              " but the expressive track is disabled.",
          });
        }
      }
    }
  });

export type MotionSnapshotInput = z.infer<typeof MotionSnapshotSchema>;
