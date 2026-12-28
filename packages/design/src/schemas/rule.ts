// From ../prism src/schemas/rule.ts at e84c223.
import { z } from 'zod';
import { Slug } from './slug';

export const Tier = z.enum(['floor', 'guard', 'style', 'judgment']);
export type Tier = z.infer<typeof Tier>;

export const Layer = z.enum(['shipped', 'org', 'project']);
export type Layer = z.infer<typeof Layer>;

const Detector = z.object({
  id: z.string().min(1),
  kind: z.enum(['static', 'rendered']),
  formats: z.array(z.string()),
});

export const RuleRecord = z
  .strictObject({
    id: Slug,
    family: Slug.optional(),
    budgetPer: z.enum(['page', 'section']).optional(),
    tier: Tier,
    statement: z.string().min(1),
    guidance: z.string().min(1),
    why: z.string().min(1),
    params: z.record(z.string(), z.unknown()),
    stricter: z.record(z.string(), z.enum(['higher', 'lower', 'fewer'])).optional(),
    detectors: z.array(Detector),
    exceptions: z.enum(['never', 'with-reason', 'aesthetic-may-declare']),
  })
  .superRefine((rule, ctx) => {
    if (rule.tier === 'style') {
      if (rule.budgetPer === undefined)
        ctx.addIssue({
          code: 'custom',
          path: ['budgetPer'],
          message: 'is required on a style rule',
        });
      if (typeof rule.params.maximum !== 'number' || !Number.isFinite(rule.params.maximum))
        ctx.addIssue({
          code: 'custom',
          path: ['params', 'maximum'],
          message: 'must be a number on a style rule',
        });
    } else if (rule.budgetPer !== undefined) {
      ctx.addIssue({
        code: 'custom',
        path: ['budgetPer'],
        message: 'is only allowed on a style rule',
      });
    }
    if (rule.tier !== 'floor') return;
    if (rule.stricter === undefined) {
      ctx.addIssue({
        code: 'custom',
        path: ['stricter'],
        message: 'is required on a floor rule, with a direction for every param',
      });
      return;
    }
    for (const key of Object.keys(rule.params)) {
      if (!Object.hasOwn(rule.stricter, key))
        ctx.addIssue({ code: 'custom', path: ['stricter', key], message: 'is required' });
    }
    for (const [key, value] of Object.entries(rule.params)) {
      const direction = rule.stricter[key];
      if (typeof value === 'number' && direction === 'fewer') {
        ctx.addIssue({
          code: 'custom',
          path: ['stricter', key],
          message: `must be higher or lower, because ${key} is a number`,
        });
      } else if (Array.isArray(value) && direction !== undefined && direction !== 'fewer') {
        ctx.addIssue({
          code: 'custom',
          path: ['stricter', key],
          message: `must be fewer, because ${key} is a list`,
        });
      } else if (typeof value !== 'number' && !Array.isArray(value)) {
        ctx.addIssue({
          code: 'custom',
          path: ['params', key],
          message: 'must be a number or a list on a floor rule',
        });
      }
    }
    for (const key of Object.keys(rule.stricter)) {
      if (!Object.hasOwn(rule.params, key))
        ctx.addIssue({
          code: 'custom',
          path: ['stricter', key],
          message: 'is not a param of this rule',
        });
    }
  });

export const RuleOverride = z.strictObject({
  id: Slug,
  params: z.record(z.string(), z.unknown()).optional(),
  guidance: z.string().min(1).optional(),
  off: z.string().trim().min(1, 'must be text').optional(),
});
export type RuleOverride = z.infer<typeof RuleOverride>;
/** A project rule layer entry: an override of a shipped rule, or a new rule record. */
export type ProjectRule = RuleOverride | RuleRecord;
export type RuleRecord = z.infer<typeof RuleRecord>;

/** A detector Swash knows: its kind, and for a static detector the params it reads. */
export interface KnownDetector {
  kind: 'static' | 'rendered';
  params?: z.ZodType;
}

/** A rule as resolved for a run: the record plus the layer it came from. */
export interface Rule {
  record: RuleRecord;
  layer: Layer;
  /** Why the project switched the rule off; absent while it runs. */
  off?: string;
}
