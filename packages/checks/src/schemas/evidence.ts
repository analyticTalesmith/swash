// From ../prism src/schemas/evidence.ts at e84c223.
import * as z from 'zod';

export const RenderFinding = z.object({
  ruleId: z.string(),
  detector: z.string(),
  selector: z.string(),
  observed: z.string(),
  message: z.string(),
  /** What to change, in a sentence (Swash's own: the quick check names a fix for each finding). */
  fix: z.string().optional(),
});
export const UnverifiedElement = z.object({
  ruleId: z.string(),
  selector: z.string(),
  reason: z.string(),
});
export const Evidence = z.object({
  version: z.number().int(),
  planId: z.string(),
  page: z.string(),
  width: z.number().int(),
  /** The viewport height it was measured at (Swash's own: a fixed canvas is judged by its height). */
  height: z.number().int().optional(),
  theme: z.string().optional(),
  rulesRun: z.array(z.string()),
  findings: z.array(RenderFinding),
  omitted: z.array(z.object({ ruleId: z.string(), count: z.number().int() })),
  unverified: z.array(UnverifiedElement),
});
export type RenderFinding = z.infer<typeof RenderFinding>;
export type UnverifiedElement = z.infer<typeof UnverifiedElement>;
export type Evidence = z.infer<typeof Evidence>;
