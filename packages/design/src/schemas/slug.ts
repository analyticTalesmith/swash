// From ../prism src/schemas/slug.ts at e84c223.
import { z } from 'zod';

/** An id: lower case words joined by hyphens. */
export const Slug = z
  .string()
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'must be lower case words joined by hyphens');

/** A list in which each id appears once; a repeat is a problem at its own index. */
export function distinct<T extends z.ZodType<string>>(item: T) {
  return z.array(item).superRefine((list, ctx) => {
    list.forEach((value, index) => {
      if (list.indexOf(value) !== index)
        ctx.addIssue({ code: 'custom', path: [index], message: `repeats "${value}"` });
    });
  });
}
