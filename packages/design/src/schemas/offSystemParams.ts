// From ../prism src/schemas/offSystemParams.ts at e84c223.
import { z } from 'zod';
export const spacingParams = z.object({
  groups: z.array(z.string()),
  properties: z.array(z.string()),
});
export const typeParams = z.object({
  sizeGroups: z.array(z.string()),
  lineHeightGroups: z.array(z.string()),
});
export const OFF_PARAMS = new Map([
  ['literal-colour', z.object({})],
  ['literal-spacing', spacingParams],
  ['literal-type', typeParams],
]);
