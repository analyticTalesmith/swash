// From ../prism src/schemas/decisionNote.ts at e84c223.
import { z } from 'zod';
import { ProjectPath } from './swashJson';
import { Slug } from './slug';

const Text = z.string().min(1, 'must not be empty');

const CalendarDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'must be a date written YYYY-MM-DD')
  .refine((value) => {
    const date = new Date(`${value}T00:00:00Z`);
    return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
  }, 'must be a real calendar date');

export const DecisionNote = z.strictObject({
  id: Slug,
  date: CalendarDate,
  decision: Text,
  reasonType: z.enum(['requirement', 'evidence', 'preference'], {
    error: 'must be one of requirement, evidence, preference',
  }),
  considered: z.array(z.strictObject({ option: Text, whyLost: Text })),
  files: z.array(ProjectPath),
  /** The note this one replaces; the old note stays, read as superseded. */
  supersedes: Slug.optional(),
});
