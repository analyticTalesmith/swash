import { z } from 'zod';
import { Slug } from './slug';

/** The design package file that records the reason for each named default a design uses (ADR 0016). */
export const REASONS_FILE = 'design/reasons.md';

/** The rule family whose rules are named defaults: each fires only when no recorded reason covers it. */
export const NAMED_DEFAULTS = 'named-defaults';

/** Where a reason may come from, in the order ADR 0016 weighs them. */
export const ReasonSource = z.enum(['brand', 'aesthetic', 'sector', 'brief'], {
  error: 'must be one of brand, aesthetic, sector, brief',
});

/**
 * The front matter of `design/reasons.md`: each named default the design uses, with its reason, written before
 * the build. The prose after it holds every other choice and its reason.
 */
export const DesignReasons = z.strictObject({
  id: z.literal('reasons'),
  defaults: z.array(
    z.strictObject({
      rule: Slug,
      // Optional so that a reason with no source is still read: the check then reports the default and asks
      // where the reason comes from, rather than failing the whole design folder.
      source: ReasonSource.optional(),
      reason: z.string().trim().min(1, 'must say why'),
    }),
  ),
});
export type DesignReasons = z.infer<typeof DesignReasons>;
