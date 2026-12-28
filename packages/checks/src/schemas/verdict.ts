// From ../prism src/schemas/verdict.ts at e84c223.
import * as z from 'zod';
import { Coverage } from '@swash/design';
import { RenderPlan } from './renderPlan';
import { Finding, FindingGroup } from './finding';

export const Verdict = z.object({
  result: z.enum(['findings', 'clean', 'incomplete']),
  /** The number of findings in the list, as the tools give it with `detail: "all"`. */
  total: z.number().int().optional(),
  findings: z.array(Finding),
  coverage: Coverage,
  renderPlan: RenderPlan.optional(),
});
export type Verdict = z.infer<typeof Verdict>;

/** What was read and skipped, counted: the default answer's coverage. */
export const CoverageSummary = Coverage.omit({ read: true, skipped: true }).extend({
  /** Files read, by format. */
  read: z.record(z.string(), z.number().int()),
  /** Files skipped, by reason; a file is named when it is the only one with its reason (a parse error). */
  skipped: z.array(
    z.union([
      z.object({ reason: z.string(), count: z.number().int() }),
      z.object({ reason: z.string(), file: z.string() }),
    ]),
  ),
});
export type CoverageSummary = z.infer<typeof CoverageSummary>;

/** The answer `check` and `verify` give by default (`detail: "grouped"`). */
export const GroupedVerdict = z.object({
  result: Verdict.shape.result,
  /** Every finding, a finding the same in every theme counted once: the entries' counts add up to it. */
  total: z.number().int(),
  findings: z.array(z.union([Finding, FindingGroup])),
  coverage: CoverageSummary,
  renderPlan: RenderPlan.optional(),
});
export type GroupedVerdict = z.infer<typeof GroupedVerdict>;
