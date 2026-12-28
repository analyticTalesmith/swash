import type { z } from 'zod';
import { seededRandom } from './random';
import type { CombinationsInput, GenerateAnswer } from './schemas';

/** The levels in a new order each call (Fisher-Yates). */
function shuffle(levels: readonly string[], random: () => number): string[] {
  const shuffled = [...levels];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j]!, shuffled[i]!];
  }
  return shuffled;
}

/** `count` levels: all of them in a random order, then all again in another, so none repeats early. */
function deal(levels: readonly string[], count: number, random: () => number): string[] {
  const dealt: string[] = [];
  while (dealt.length < count) dealt.push(...shuffle(levels, random));
  return dealt.slice(0, count);
}

/**
 * Seeded combinations of an idea's facets, one level of each. Chance pairs the levels, so the designer's habit
 * doesn't (skills/design-start/idea.md in the plugin).
 */
export function combinations(input: z.output<typeof CombinationsInput>): GenerateAnswer {
  const random = seededRandom(input.seed);
  const dealt = Object.entries(input.facets).map(
    ([facet, levels]) => [facet, deal(levels, input.count, random)] as const,
  );
  return {
    generator: 'combinations',
    files: [],
    report: [],
    notes: [],
    combinations: Array.from({ length: input.count }, (_, i) =>
      Object.fromEntries(dealt.map(([facet, levels]) => [facet, levels[i]!])),
    ),
  };
}
