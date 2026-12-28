// From ../prism src/logic/generators/spacing.ts at e84c223.
import type { z } from 'zod';
import type { GenerateAnswer, SpacingInput } from './schemas';
import { TABLES } from './tables';

/** The browser's default root font size: steps are given in px and written in rem. */
const ROOT_PX = 16;

export function spacing(input: z.output<typeof SpacingInput>): GenerateAnswer {
  const space: Record<string, unknown> = {};
  for (let n = 1; n <= input.steps; n++)
    space[n] = {
      $type: 'dimension',
      $value: {
        value:
          (input.unit * (input.shape === 'linear' ? n : (TABLES.geometric[n - 1] ?? 0))) / ROOT_PX,
        unit: 'rem',
      },
    };
  return {
    generator: 'spacing',
    files: [{ path: 'space.json', tokens: { space } }],
    report: [],
    notes: [],
  };
}
