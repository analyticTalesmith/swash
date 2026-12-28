// From ../prism src/logic/generators/generate.ts at e84c223. It runs colour, spacing and directions, plus Swash's
// own combinations; contrast
// and type scale are the engine's tools (ADR 0015). The floors come from the project's rule layer, which the
// local server always has.
import {
  DesignError,
  KNOWN_DETECTORS,
  loadShippedRules,
  validateProject,
  type ProjectFiles,
} from '@swash/design';
import { corpus } from '../corpus';
import { writeMissingSettings } from '../settings';
import type { z } from 'zod';
import { colour } from './colour';
import { combinations } from './combinations';
import { directions } from './directions';
import {
  ColourInput,
  CombinationsInput,
  DirectionsInput,
  SpacingInput,
  type GenerateAnswer,
  type GenerateInput,
} from './schemas';
import { spacing } from './spacing';
import { TABLES } from './tables';

/** Parses a generator's own input, naming the field of the first problem. */
function parse<T extends z.ZodType>(schema: T, input: unknown): z.output<T> {
  const result = schema.safeParse(input);
  if (!result.success) {
    const issue = result.error.issues[0];
    throw new DesignError(`${issue?.path.join('.') || 'input'}: ${issue?.message}`);
  }
  return result.data;
}

export async function generate(
  request: z.output<typeof GenerateInput>,
  files: ProjectFiles,
): Promise<GenerateAnswer> {
  const { rules } = await validateProject(files, {
    shipped: await loadShippedRules(),
    detectors: KNOWN_DETECTORS,
    knowledge: corpus,
  });
  const params = (name: string) =>
    rules.find((rule) => rule.record.id === name)?.record.params ?? {};
  let answer: GenerateAnswer;
  switch (request.generator) {
    case 'colour':
      answer = colour(
        parse(ColourInput, request.input),
        Number(params('text-contrast-minimum').normalRatio),
        Number(params('non-text-contrast-minimum').minimumRatio),
      );
      break;
    case 'spacing':
      answer = spacing(parse(SpacingInput, request.input));
      break;
    case 'directions':
      answer = directions(parse(DirectionsInput, request.input), corpus());
      break;
    case 'combinations':
      answer = combinations(parse(CombinationsInput, request.input));
      break;
  }
  if (request.write) {
    const seed = request.generator === 'colour' ? parse(ColourInput, request.input).seed : 0;
    const writes = answer.files.map((file) => ({
      path: `design/work/${request.generator}-${seed}/tokens/${file.path}`,
      text: `${JSON.stringify(file.tokens, null, TABLES.indent)}\n`,
    }));
    // Every file is checked before any is written, so a refused run leaves the proposal as it was.
    for (const file of writes) {
      await files.checkGenerated(file.path);
      const location = await files.locate(file.path);
      if (
        'kind' in location &&
        (location.kind !== 'file' || (await files.read(file.path)) !== file.text)
      )
        throw new DesignError(`${file.path} already exists and differs`);
      if ('refused' in location && location.refused !== 'does not exist')
        throw new DesignError(`${file.path}: ${location.refused}`);
    }
    await writeMissingSettings(files);
    for (const file of writes) await files.write(file.path, file.text);
  }
  return answer;
}
