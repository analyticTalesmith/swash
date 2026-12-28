// From ../prism src/schemas/feedback.ts at e84c223.
import { z } from 'zod';
import { artifactPick } from './artifactPick';
import { Slug } from './slug';

const Text = z.string().trim().min(1);
const DateValue = z.iso.date();
export const FeedbackNote = z.strictObject({
  id: Slug,
  date: DateValue,
  status: z.enum(['open', 'changed', 'accepted']),
  target: z.union([
    artifactPick([]).safeExtend({ artifact: Slug }),
    z.strictObject({ route: Text, selector: Text }),
    z.strictObject({ kit: Slug }),
  ]),
  width: z.number().int().optional(),
  state: Text.optional(),
  accepted: DateValue.optional(),
  outsideTarget: Text.optional(),
});
export type FeedbackNote = z.infer<typeof FeedbackNote>;
