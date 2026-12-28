// From ../prism src/logic/checks/staticDetector.ts at e84c223.
import type { Root } from 'postcss';
import type * as z from 'zod';
import type { Finding } from '../schemas/finding';
import type { Rule } from '@swash/design';

export interface StaticDetector {
  id: string;
  format: string;
  /** The rule params this detector reads; a rule using it must satisfy them. */
  params: z.ZodType;
  run(root: Root, file: string, rule: Rule): Finding[];
}
