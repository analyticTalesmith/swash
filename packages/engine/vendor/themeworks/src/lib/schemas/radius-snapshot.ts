/**
 * Zod schema for RadiusSnapshot — the canonical input to the Radius compile API.
 *
 * Mirrors the TypeScript types in `lib/engine/radius/types.ts` so a request body
 * can be validated end-to-end before reaching the compiler. The engine types
 * remain the source of truth for shape; this schema is the runtime contract for
 * `POST /v1/radius/compile` (per spec §10) and the client-side URL → snapshot
 * hydration path (per spec §9.4).
 *
 * Key validation rules (spec §10.1):
 *  - Unit policy: radius is always px (UDS §9.3). Any string value carrying a
 *    rem / em / % / vw / etc. unit is REJECTED at the schema layer.
 *  - Step ids must match the canonical step list for the active stepCount.
 *  - Asymmetric corners must have exactly 4 entries (or 8 for elliptical mode).
 *  - squircleFactor is REQUIRED iff cornerStyle === "continuous"; range [2, 4].
 *  - geometricRatio is REQUIRED iff curveShape === "geometric"; range [1.4, 2.2].
 *  - Per-step RadiusStepValue.px is in [0, 9999].
 *  - overrides + roles + theme maps modeled as z.object(partial) NOT
 *    z.record(enum, ...) — same Zod v4 trap typography-input.ts and
 *    shadow-snapshot.ts already document.
 *
 * Spec: .claude/docs/planning/tools/radius.md §10 (HTTP endpoint), §14 F3
 * (this slice), §16 Q5 (pillValuePx stays `number` for v1).
 */

import { z } from "zod";

import { PaletteSchema } from "./palette";

// ─── Px scalar primitive (unit-policy enforcer) ────────────────────────────

const PxScalarSchema = z
  .number({
    error:
      "px value must be a number (rem / em / % strings are rejected per UDS §9.3)",
  })
  .refine((n) => Number.isFinite(n), {
    message: "px value must be a finite number",
  })
  .refine((n) => n >= 0 && n <= 9999, {
    message: "px value must be in range [0, 9999]",
  });

// ─── Enums ─────────────────────────────────────────────────────────────────

export const RadiusStepIdSchema = z.enum([
  "0",
  "50",
  "100",
  "200",
  "250",
  "300",
  "350",
  "400",
  "450",
  "500",
  "pill",
]);

export const CanonicalStepIdSchema = z.enum([
  "0",
  "100",
  "200",
  "300",
  "400",
  "500",
  "pill",
]);

export const RadiusStepCountSchema = z.union([
  z.literal(5),
  z.literal(7),
  z.literal(9),
]);

export const RadiusCurveShapeSchema = z.enum([
  "linear",
  "geometric",
  "authored",
]);

export const CornerStyleSchema = z.enum([
  "uniform",
  "continuous",
  "asymmetric",
  "organic",
]);

export const TshirtAliasSchema = z.enum([
  "none",
  "xs",
  "sm",
  "md",
  "lg",
  "xl",
  "interactive",
  "pill",
  "organic",
]);

export const SystemPresetIdSchema = z.enum([
  "uds-default",
  "material-3",
  "apple-hig",
  "fluent-2",
  "carbon",
  "polaris",
  "cottagecore-organic",
  "brutalist-zero",
  "pill-heavy-pharma",
  "asymmetric-art-deco",
  "custom",
]);

export const RoleIdSchema = z.enum([
  "button",
  "card",
  "card-content",
  "input",
  "dialog",
  "dialog-content",
  "badge",
  "chip",
  "surface",
  "overlay",
  "tag",
  "avatar",
]);

/** Canonical step ids that anchor every preset (spec §3.3 tables). */
const CANONICAL_STEP_IDS = [
  "0",
  "100",
  "200",
  "300",
  "400",
  "500",
  "pill",
] as const;

/** Step ids for step count 5 (UDS-trimmed): drops 100 and 500. */
const STEP_IDS_5 = ["0", "200", "300", "400", "pill"] as const;

/** Step ids for step count 9: inserts 50 / 250 / 350 / 450 intermediates. */
const STEP_IDS_9 = [
  "0",
  "50",
  "100",
  "200",
  "250",
  "300",
  "350",
  "400",
  "450",
  "500",
  "pill",
] as const;

function stepIdsForCount(count: 5 | 7 | 9): readonly string[] {
  if (count === 5) return STEP_IDS_5;
  if (count === 7) return CANONICAL_STEP_IDS;
  return STEP_IDS_9;
}

// ─── RadiusStepValue (discriminated union per kind) ────────────────────────

const UniformStepValueSchema = z.object({
  kind: z.literal("uniform"),
  px: PxScalarSchema,
});

/**
 * Asymmetric (4-corner) value. Tuple of [TL, TR, BR, BL] in px.
 *
 * Refinement on length pairs with the spec §11.1 rule: a 3-tuple like
 * [1, 2, 3] is REJECTED with a typed error.
 */
const AsymmetricStepValueSchema = z.object({
  kind: z.literal("asymmetric"),
  // Tuple shape matches the engine RadiusStepValue ([TL TR BR BL]). z.tuple
  // enforces both length AND element type so downstream TS consumers get the
  // narrow tuple they expect (was: z.array.refine, which left it as
  // `number[]` and forced unsafe `as` casts in the tool state).
  corners: z.tuple([
    PxScalarSchema,
    PxScalarSchema,
    PxScalarSchema,
    PxScalarSchema,
  ]),
});

const Asymmetric8StepValueSchema = z.object({
  kind: z.literal("asymmetric8"),
  corners: z.tuple([
    PxScalarSchema,
    PxScalarSchema,
    PxScalarSchema,
    PxScalarSchema,
    PxScalarSchema,
    PxScalarSchema,
    PxScalarSchema,
    PxScalarSchema,
  ]),
});

/**
 * Organic (percentage-blob) shape. The shorthand string is a literal CSS
 * percentage shorthand (e.g., "30% 70% 70% 30% / 30% 30% 70% 70%"). The
 * schema validates only that the string is non-empty and contains the %
 * literal; format-level parsing lives in `corner-style/organic.ts` (F5).
 */
const OrganicStepValueSchema = z.object({
  kind: z.literal("organic"),
  shorthand: z
    .string()
    .min(1, "organic shorthand must be a non-empty string")
    .refine((s) => /%/.test(s), {
      message:
        "organic shorthand must contain percentage values (e.g., 30% 70% 70% 30%)",
    }),
});

export const RadiusStepValueSchema = z.discriminatedUnion("kind", [
  UniformStepValueSchema,
  AsymmetricStepValueSchema,
  Asymmetric8StepValueSchema,
  OrganicStepValueSchema,
]);

// ─── Universal params ──────────────────────────────────────────────────────

/**
 * Universal params per spec §3.2.
 *
 * Conditional validations:
 *  - geometricRatio required iff curveShape === "geometric"; range [1.4, 2.2].
 *  - squircleFactor is required iff cornerStyle === "continuous"; the
 *    cross-object check (cornerStyle lives at the snapshot scope) runs in the
 *    snapshot-level superRefine below. Range here is [2, 4] when present.
 */
const RadiusUniversalParamsSchema = z
  .object({
    stepCount: RadiusStepCountSchema,
    curveShape: RadiusCurveShapeSchema,
    geometricRatio: z
      .number()
      .min(1.4, "geometricRatio must be in [1.4, 2.2]")
      .max(2.2, "geometricRatio must be in [1.4, 2.2]")
      .optional(),
    pillValuePx: z
      .number()
      .min(
        0,
        "pillValuePx must be in [0, 9999] (0 is valid for brutalist-zero per spec §3.4.2)",
      )
      .max(9999, "pillValuePx exceeds the px ceiling (9999)"),
    squircleFactor: z
      .number()
      .min(2, "squircleFactor must be in [2, 4]")
      .max(4, "squircleFactor must be in [2, 4]")
      .optional(),
    jitter: z
      .number()
      .min(0, "jitter must be in [0, 1]")
      .max(1, "jitter must be in [0, 1]"),
    irregularitySeed: z
      .number()
      .int("irregularitySeed must be an integer")
      .min(0, "irregularitySeed must be a non-negative uint32")
      .max(0xffffffff, "irregularitySeed exceeds uint32 range"),
  })
  .refine(
    (u) => u.curveShape !== "geometric" || typeof u.geometricRatio === "number",
    {
      message:
        "geometricRatio is required when curveShape is geometric (range [1.4, 2.2])",
      path: ["geometricRatio"],
    },
  );

// ─── Role binding (discriminated union) ────────────────────────────────────

const AliasRoleBindingSchema = z.object({
  kind: z.literal("alias"),
  alias: TshirtAliasSchema,
});

const PinnedRoleBindingSchema = z.object({
  kind: z.literal("pinned"),
  px: PxScalarSchema,
});

/**
 * Triad binding — the nesting-aware role binding used by container roles
 * (card / dialog / overlay / surface). The insetSource can be a Spacing
 * tool reference OR an inline literal (per architecture §9.5).
 */
const TriadRoleBindingSchema = z.object({
  kind: z.literal("triad"),
  outerAlias: TshirtAliasSchema,
  insetSource: z.union([
    z.literal("spacing-tool"),
    z.object({
      kind: z.literal("literal"),
      px: PxScalarSchema,
    }),
  ]),
});

export const RoleBindingSchema = z.discriminatedUnion("kind", [
  AliasRoleBindingSchema,
  PinnedRoleBindingSchema,
  TriadRoleBindingSchema,
]);

// ─── Roles + per-step overrides + theme overrides ──────────────────────────

/**
 * Per-role binding map. Each role id is OPTIONAL.
 *
 * Modeled as z.object({...optional}) rather than z.record(RoleId, ...) because
 * Zod v4 z.record enforces every enum key as required, which conflicts with
 * the engine type Partial<Record<RoleId, RoleBinding>>. Same lesson
 * typography-input.ts and shadow-snapshot.ts document.
 */
const RolesMapSchema = z.object({
  button: RoleBindingSchema.optional(),
  card: RoleBindingSchema.optional(),
  "card-content": RoleBindingSchema.optional(),
  input: RoleBindingSchema.optional(),
  dialog: RoleBindingSchema.optional(),
  "dialog-content": RoleBindingSchema.optional(),
  badge: RoleBindingSchema.optional(),
  chip: RoleBindingSchema.optional(),
  surface: RoleBindingSchema.optional(),
  overlay: RoleBindingSchema.optional(),
  tag: RoleBindingSchema.optional(),
  avatar: RoleBindingSchema.optional(),
});

/**
 * Per-step map (used by `steps` and `overrides`). Same z.object(partial)
 * pattern. Keys with no entry mean "use the preset value at this step."
 */
const StepsMapSchema = z.object({
  "0": RadiusStepValueSchema.optional(),
  "50": RadiusStepValueSchema.optional(),
  "100": RadiusStepValueSchema.optional(),
  "200": RadiusStepValueSchema.optional(),
  "250": RadiusStepValueSchema.optional(),
  "300": RadiusStepValueSchema.optional(),
  "350": RadiusStepValueSchema.optional(),
  "400": RadiusStepValueSchema.optional(),
  "450": RadiusStepValueSchema.optional(),
  "500": RadiusStepValueSchema.optional(),
  pill: RadiusStepValueSchema.optional(),
});

/**
 * Per-theme alias override map. Each t-shirt alias may bind to a step id
 * under a specific theme (light / dark). Modeled with the z.object(partial)
 * trap workaround.
 */
const ThemeAliasMapSchema = z.object({
  none: CanonicalStepIdSchema.optional(),
  xs: CanonicalStepIdSchema.optional(),
  sm: CanonicalStepIdSchema.optional(),
  md: CanonicalStepIdSchema.optional(),
  lg: CanonicalStepIdSchema.optional(),
  xl: CanonicalStepIdSchema.optional(),
  interactive: CanonicalStepIdSchema.optional(),
  pill: CanonicalStepIdSchema.optional(),
  organic: CanonicalStepIdSchema.optional(),
});

const ThemeOverridesSchema = z.object({
  light: ThemeAliasMapSchema.optional(),
  dark: ThemeAliasMapSchema.optional(),
});

// ─── The snapshot ──────────────────────────────────────────────────────────

/**
 * Wire-format snapshot for POST /v1/radius/compile and URL hydration.
 *
 * Snapshot-level refinements (run after per-field validation):
 *  1. squircleFactor required iff cornerStyle === "continuous".
 *  2. steps and overrides keys must match the active step count canonical
 *     step list.
 *  3. Asymmetric step values corner count is enforced inside the
 *     discriminated union (RadiusStepValueSchema).
 */
export const RadiusSnapshotSchema = z
  .object({
    version: z.literal(1),
    systemPreset: SystemPresetIdSchema,
    universal: RadiusUniversalParamsSchema,
    cornerStyle: CornerStyleSchema,
    steps: StepsMapSchema,
    overrides: StepsMapSchema.optional(),
    roles: RolesMapSchema.optional(),
    themeOverrides: ThemeOverridesSchema.optional(),
    /** Project prefix per CLAUDE.md (CSS variables prefixed with project prefix, default tw). */
    prefix: z
      .string()
      .regex(
        /^[a-z][a-z0-9-]*$/,
        "prefix must match /^[a-z][a-z0-9-]*$/ (lowercase kebab)",
      )
      .optional(),
  })
  .superRefine((snapshot, ctx) => {
    // 1. squircleFactor required iff cornerStyle === "continuous".
    if (
      snapshot.cornerStyle === "continuous" &&
      typeof snapshot.universal.squircleFactor !== "number"
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["universal", "squircleFactor"],
        message:
          "squircleFactor is required when cornerStyle is continuous (range [2, 4])",
      });
    }

    // 2. steps + overrides keys must match the active step count.
    const allowedSteps = new Set(stepIdsForCount(snapshot.universal.stepCount));
    for (const stepId of Object.keys(snapshot.steps)) {
      if (!allowedSteps.has(stepId)) {
        ctx.addIssue({
          code: "custom",
          path: ["steps", stepId],
          message:
            "step id " +
            stepId +
            " is not in the active step list for stepCount=" +
            snapshot.universal.stepCount,
        });
      }
    }
    if (snapshot.overrides) {
      for (const stepId of Object.keys(snapshot.overrides)) {
        if (!allowedSteps.has(stepId)) {
          ctx.addIssue({
            code: "custom",
            path: ["overrides", stepId],
            message:
              "override step id " +
              stepId +
              " is not in the active step list for stepCount=" +
              snapshot.universal.stepCount,
          });
        }
      }
    }
  });

export type RadiusSnapshot = z.infer<typeof RadiusSnapshotSchema>;

// ─── Outer request body (snapshot + optional palette + optional outputs) ───

export const RadiusCompileRequestSchema = z.object({
  snapshot: RadiusSnapshotSchema,
  palette: PaletteSchema.optional(),
  outputs: z
    .array(
      z.enum(["tailwind-v4", "css-variables", "json", "themeworks-handoff"]),
    )
    .optional(),
});

export type RadiusCompileRequest = z.infer<typeof RadiusCompileRequestSchema>;
