// From ../prism src/schemas/userFlow.ts at e84c223.
import { z } from 'zod';
import { Slug } from './slug';

export const UserFlow = z.strictObject({
  id: Slug,
  components: z.array(Slug).optional(),
  contracts: z.array(Slug).optional(),
});
export type UserFlow = z.infer<typeof UserFlow>;
