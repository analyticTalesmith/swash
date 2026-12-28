// From ../prism src/logic/generators/directions.ts at e84c223. An aesthetic's fields come parsed from
// @swash/knowledge's Entry instead of being parsed here.
import { DesignError } from '@swash/design';
import type { AestheticFields, Entry } from '@swash/knowledge';
import type { z } from 'zod';
import { seededRandom } from './random';
import { DirectionsInput, type GenerateAnswer } from './schemas';

/**
 * A seeded draw of distinct aesthetics that name the medium and the brief's registers. It widens to fewer
 * registers when too few aesthetics name them all (and says so), serves each register before repeating one,
 * and prefers an aesthetic that brings a colour scheme the earlier picks did not use.
 */
export function directions(
  input: z.output<typeof DirectionsInput>,
  knowledge: readonly Pick<Entry, 'kind' | 'id' | 'aesthetic'>[],
): GenerateAnswer {
  const idsOf = (kind: Entry['kind']) =>
    knowledge.filter((entry) => entry.kind === kind).map((entry) => entry.id);
  const registers = idsOf('register');
  for (const [index, register] of input.registers.entries())
    if (!registers.includes(register))
      throw new DesignError(
        `registers.${index}: unknown register "${register}". The registers are: ${registers.join(', ')}.`,
      );
  const media = idsOf('medium');
  if (!media.includes(input.medium))
    throw new DesignError(
      `medium: unknown medium "${input.medium}". The media are: ${media.join(', ')}.`,
    );
  const aesthetics = knowledge.filter((entry) => entry.kind === 'aesthetic');
  for (const [index, id] of input.exclude.entries())
    if (!aesthetics.some((entry) => entry.id === id))
      throw new DesignError(
        `exclude.${index}: unknown aesthetic "${id}". knowledge-search {"kind":"aesthetic"} lists them.`,
      );
  const usable = aesthetics
    .filter((entry) => !input.exclude.includes(entry.id))
    .flatMap(({ id, aesthetic }) => (aesthetic ? [{ id, fields: aesthetic }] : []))
    .filter(({ fields }) => fields.media.includes(input.medium));
  const named = (fields: AestheticFields) =>
    input.registers.filter((register) => fields.registers.includes(register)).length;
  let needed = input.registers.length;
  let eligible = usable.filter(({ fields }) => named(fields) >= needed);
  while (eligible.length < input.count && needed > 1) {
    needed--;
    eligible = usable.filter(({ fields }) => named(fields) >= needed);
  }
  const notes =
    needed < input.registers.length
      ? [
          `Too few aesthetics name all of ${input.registers.join(', ')}; the draw took those naming ${needed} of the ${input.registers.length} registers.`,
        ]
      : [];
  if (eligible.length < input.count)
    throw new DesignError(
      `Only ${eligible.length} aesthetics name ${input.registers.join(', ')} and ${input.medium}; ${
        DirectionsInput.shape.count.safeParse(eligible.length).success
          ? `ask for ${eligible.length}.`
          : 'choose other registers or another medium.'
      }`,
    );
  const random = seededRandom(input.seed);
  const remaining = [...eligible];
  const served = new Set<string>();
  const schemes = new Set<string>();
  const drawn: NonNullable<GenerateAnswer['directions']> = [];
  while (drawn.length < input.count) {
    let candidates = remaining;
    if (drawn.length) {
      const unserved = candidates.filter(({ fields }) =>
        input.registers.some(
          (register) => !served.has(register) && fields.registers.includes(register),
        ),
      );
      if (unserved.length) candidates = unserved;
      const bringsNew = candidates.filter(({ fields }) =>
        fields.schemeTypes.some((scheme) => !schemes.has(scheme)),
      );
      if (bringsNew.length) candidates = bringsNew;
    }
    const picked = candidates[Math.floor(random() * candidates.length)];
    if (!picked) throw new DesignError('No eligible aesthetic remains.');
    remaining.splice(remaining.indexOf(picked), 1);
    const register =
      input.registers.find((r) => !served.has(r) && picked.fields.registers.includes(r)) ??
      input.registers.find((r) => picked.fields.registers.includes(r));
    if (!register) throw new DesignError('The aesthetic has no matching register.');
    served.add(register);
    for (const scheme of picked.fields.schemeTypes) schemes.add(scheme);
    const lens =
      input.lens && picked.fields.lenses.length
        ? picked.fields.lenses[Math.floor(random() * picked.fields.lenses.length)]
        : undefined;
    drawn.push({ aesthetic: picked.id, register, ...(lens === undefined ? {} : { lens }) });
  }
  return { generator: 'directions', files: [], report: [], notes, directions: drawn };
}
