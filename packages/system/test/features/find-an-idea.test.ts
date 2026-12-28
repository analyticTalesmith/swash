// The dealing runs through the generate tool's public run. The acceptance scenarios are the owner's read of
// samples.
import path from 'node:path';
import { describeFeature, loadFeature } from '@amiceli/vitest-cucumber';
import { expect } from 'vitest';
import { generateTool } from '../../src';
import type { GenerateAnswer } from '../../src/generate/schemas';
import { failure, makeProject, REPO, run } from '../support';

const feature = await loadFeature(path.join(REPO, 'specs/features/find-an-idea.feature'));
const EMPTY = makeProject();

const deal = async (input: Record<string, unknown>) =>
  (await run<GenerateAnswer>(generateTool, { generator: 'combinations', input }, EMPTY))
    .combinations ?? [];

describeFeature(
  feature,
  ({ Scenario }) => {
    Scenario('deals-combinations-of-facets', ({ Given, When, Then, And }) => {
      const facets: Record<string, string[]> = {
        time: ['dawn', 'the last bus home', 'washday', 'first frost', 'closing time'],
        place: ['a kitchen table', 'a ferry deck', 'a shed'],
        material: ['waxed paper'],
      };
      const request = { facets, count: 12, seed: 7 };
      let dealt: Record<string, string>[] = [];
      Given('facets that each have one or more levels, a count and a seed', () => {});
      When('the combinations are dealt', async () => {
        dealt = await deal(request);
      });
      Then('each combination holds one level of every facet', () => {
        expect(dealt).toHaveLength(12);
        for (const combination of dealt) {
          expect(Object.keys(combination)).toEqual(Object.keys(facets));
          for (const [facet, levels] of Object.entries(facets))
            expect(levels).toContain(combination[facet]);
        }
      });
      And('every level of a facet is dealt before any of its levels repeats', () => {
        for (const [facet, levels] of Object.entries(facets))
          for (let start = 0; start < dealt.length; start += levels.length) {
            const round = dealt.slice(start, start + levels.length).map((c) => c[facet]);
            expect(new Set(round).size).toBe(round.length);
          }
      });
      And('the same seed deals the same combinations', async () => {
        expect(await deal(request)).toEqual(dealt);
        // Chance deals them: without this, a deal in the order written would pass the steps above.
        expect(await deal({ ...request, seed: 8 })).not.toEqual(dealt);
      });
    });

    Scenario('refuses-a-facet-with-no-levels', ({ Given, When, Then }) => {
      let message = '';
      Given('a facet with no levels', () => {});
      When('the combinations are dealt', async () => {
        message = (await failure(deal({ facets: { time: ['dawn'], place: [] } }))).message;
      });
      Then('the error names the facet and says it needs at least one level', () => {
        expect(message).toContain('facets.place');
        expect(message).toContain('needs at least one level');
      });
    });
  },
  { excludeTags: ['acceptance'] },
);
