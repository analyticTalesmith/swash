// From ../prism src/schemas/checkInput.ts at e84c223, without `project`: a local tool works in the folder the
// local server started in, never one named in its input (ADR 0015).
import * as z from 'zod';

export const CheckInput = z.strictObject({
  paths: z
    .array(z.string())
    .optional()
    .describe('Files or folders to check, relative to the project. Default: the whole project.'),
  pages: z
    .array(z.string())
    .optional()
    .describe('Local addresses (localhost) of running pages to render as well.'),
  rules: z.array(z.string()).optional().describe('Rule ids to run. Default: every rule in effect.'),
  detail: z
    .enum(['grouped', 'all'])
    .optional()
    .describe(
      'grouped (the default): one entry per rule and file or page, listing each place with its value and the tokens to use there, and the coverage counted; all: every finding on its own, with the full coverage.',
    ),
});
export type CheckInput = z.infer<typeof CheckInput>;
