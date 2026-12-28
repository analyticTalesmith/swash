// From ../prism src/schemas/finding.ts at e84c223.
import * as z from 'zod';
import { Layer, Tier } from '@swash/design';

export const FindingLocation = z.union([
  z.object({ file: z.string(), line: z.number().int().min(1), column: z.number().int().min(1) }),
  z.object({ page: z.string(), selector: z.string() }),
]);

export const Finding = z.object({
  ruleId: z.string(),
  tier: Tier,
  layer: Layer,
  detector: z.string(),
  location: FindingLocation,
  widths: z.array(z.number().int()).optional(),
  /** The theme (light, dark) a rendered finding was found in; absent for a project with one theme and for static findings. */
  mode: z.string().optional(),
  /** The themes a rendered finding was found in alike, when it was the same in more than one. */
  modes: z.array(z.string()).optional(),
  observed: z.string(),
  message: z.string(),
  fix: z.object({ replacement: z.string(), note: z.string() }).optional(),
  /**
   * The tokens the message names, each as the message writes it, so a grouped place can say what to use. The
   * message names each token once and nothing before it with the same text: grouping writes its first match as
   * `<token>`.
   */
  tokens: z.array(z.string()).optional(),
});
export type Finding = z.infer<typeof Finding>;

/** One place of a grouped entry: where, what is there, and what to use. */
export const Place = z.object({
  line: z.number().int().min(1).optional(),
  column: z.number().int().min(1).optional(),
  selector: z.string().optional(),
  widths: z.array(z.number().int()).optional(),
  observed: z.string(),
  /** The tokens to use here, standing for the message's `<token>`s in order. */
  tokens: z.array(z.string()).optional(),
  fix: z.string().optional(),
});

/** The findings one rule made in one file or page, as `check` and `verify` give them by default. */
export const FindingGroup = z.object({
  ruleId: z.string(),
  tier: Tier,
  layer: Layer,
  detector: z.string(),
  file: z.string().optional(),
  page: z.string().optional(),
  mode: z.string().optional(),
  modes: z.array(z.string()).optional(),
  count: z.number().int().min(2),
  /** The places, by the advice they share: a message names its tokens as `<token>`, each place gives them. */
  advice: z.array(z.object({ message: z.string(), places: z.array(Place) })),
});
export type Place = z.infer<typeof Place>;
export type FindingGroup = z.infer<typeof FindingGroup>;
