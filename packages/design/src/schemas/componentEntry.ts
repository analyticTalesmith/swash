// From ../prism src/schemas/componentEntry.ts at e84c223.
import { z } from 'zod';
import { ProjectPath } from './swashJson';
import { Slug } from './slug';

const Text = z.string().min(1, 'must not be empty');

/** A token path, or a path then `.*` for every token under it. */
export const TokenPattern = z
  .string()
  .regex(
    /^[A-Za-z0-9_-]+(\.[A-Za-z0-9_-]+)*(\.\*)?$/,
    'must be a token path or a path then .*; each part is letters, digits, - and _',
  );

export const ComponentEntry = z.strictObject({
  id: Slug,
  source: z.enum(['observed', 'inferred']).optional(),
  from: Text.optional(),
  aliases: z.array(Text).optional(),
  code: ProjectPath.optional(),
  export: Text.optional(),
  variants: z.array(Slug).optional(),
  states: z.array(Slug).optional(),
  tokens: z.array(TokenPattern).optional(),
  contracts: z.array(Slug).optional(),
});
export type ComponentEntry = z.infer<typeof ComponentEntry>;
