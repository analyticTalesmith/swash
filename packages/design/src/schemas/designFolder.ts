// From ../prism src/schemas/designFolder.ts at e84c223.
import { z } from 'zod';
import { Slug } from './slug';

/** One thing wrong in one design file. `field` is a dotted path, or `(file)` or `(body)`. */
export const Problem = z.object({ file: z.string(), field: z.string(), message: z.string() });
export type Problem = z.infer<typeof Problem>;

/** The front matter every authored entry shares until its kind has its own schema. */
export const DesignEntry = z.looseObject({ id: Slug });
