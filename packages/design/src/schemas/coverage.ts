// From ../prism src/schemas/coverage.ts at e84c223.
import { z } from 'zod';
import { ReasonSource } from './reasons';

export const Coverage = z.object({
  read: z.array(z.object({ file: z.string(), format: z.string() })),
  skipped: z.array(z.object({ file: z.string(), reason: z.string() })),
  rulesRun: z.array(z.string()),
  needsRender: z.array(z.string()),
  needsPerson: z.array(z.string()),
  rulesOff: z.array(z.object({ ruleId: z.string(), reason: z.string() })).default([]),
  /** Named defaults that did not run because design/reasons.md gives each a reason and its source (ADR 0016). */
  defaultsAccepted: z
    .array(z.object({ ruleId: z.string(), source: ReasonSource, reason: z.string() }))
    .default([]),
  rendered: z
    .array(
      z.object({
        page: z.string(),
        widths: z.array(z.number().int()),
        missing: z.array(z.number().int()),
      }),
    )
    .default([]),
  unverified: z
    .array(
      z.object({
        page: z.string(),
        ruleId: z.string(),
        selector: z.string(),
        reason: z.string(),
        widths: z.array(z.number().int()),
      }),
    )
    .default([]),
  omitted: z
    .array(z.object({ page: z.string(), ruleId: z.string(), count: z.number().int() }))
    .default([]),
});
export type Coverage = z.infer<typeof Coverage>;
