// From ../prism src/schemas/interfaceContract.ts at e84c223.
import { z } from 'zod';
import { Slug } from './slug';

export const InterfaceContract = z.strictObject({ id: Slug });
export type InterfaceContract = z.infer<typeof InterfaceContract>;
