import path from 'node:path';
import { describeFeature, loadFeature } from '@amiceli/vitest-cucumber';
import type { ToolDefinition } from '@swash/registry';
import { expect, it } from 'vitest';
import { z } from 'zod';
import {
  ColourInput,
  CombinationsInput,
  DirectionsInput,
  SpacingInput,
} from '../../../../packages/system/src/generate/schemas';
import { allTools, runTool } from '../../src/tools';
import { makeProject, REPO } from '../support';

const feature = await loadFeature(
  path.join(REPO, 'specs/features/errors-say-what-to-pass.feature'),
);
const tool = (id: string) => allTools.find((t) => t.id === id)!;

/** What a tool refuses a call with: the input's issues as the front doors print them, or the error its run throws. */
async function refusalAsync(t: ToolDefinition, input: unknown): Promise<string> {
  const parsed = t.input.safeParse(input);
  if (!parsed.success)
    return parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('\n');
  try {
    await runTool(t, parsed.data, makeProject());
  } catch (error) {
    return (error as Error).message;
  }
  throw new Error('expected a refusal');
}

interface Fetched {
  found: boolean;
  message: string;
  suggestions: string[];
}
const fetch = (input: { id: string; kind?: string }) =>
  runTool(tool('knowledge-get'), input, '') as Fetched;

// A process-wide error map must leave zod's own message where it has no values to name.
it('keeps the default message for a union it cannot list the values of', () => {
  const union = z.discriminatedUnion('type', [z.object({ type: z.literal('a') })]);
  const message = union.safeParse({ type: 'b' }).error!.issues[0]!.message;
  expect(message).not.toMatch(/expected one of $/);
});

describeFeature(feature, ({ Scenario }) => {
  Scenario('names-the-accepted-values-when-an-enum-is-wrong', ({ Given, When, Then }) => {
    let message = '';
    Given('a generate call for spacing with unit 5', () => {});
    When('it is refused', async () => {
      message = await refusalAsync(tool('generate'), {
        generator: 'spacing',
        input: { unit: 5, shape: 'linear', steps: 5 },
      });
    });
    Then('the error names 4 and 8', () => {
      expect(message).toMatch(/unit:.*\b4\b.*\b8\b/);
    });
  });

  Scenario('lists-the-registers-when-one-is-unknown', ({ Given, When, Then }) => {
    let message = '';
    Given('a generate call for directions with the register "trustworthy"', () => {});
    When('it is refused', async () => {
      message = await refusalAsync(tool('generate'), {
        generator: 'directions',
        input: { registers: ['trustworthy'], medium: 'web' },
      });
    });
    Then('the error lists the registers it knows', () => {
      expect(message).toContain('trustworthy');
      for (const register of ['calm', 'luxurious', 'editorial'])
        expect(message).toContain(register);
    });
  });

  Scenario('suggests-close-entries-for-a-missing-id', ({ Given, When, Then }) => {
    let answer: { found: boolean; message: string; suggestions: string[] };
    Given('the knowledge entry id "swiss-modern"', () => {});
    When('it is fetched', () => {
      answer = runTool(tool('knowledge-get'), { id: 'swiss-modern' }, '') as typeof answer;
    });
    Then(
      'the answer says it was not found and names up to three close ids, including swiss-international',
      () => {
        expect(answer.found).toBe(false);
        expect(answer.message).toContain('No entry "swiss-modern"');
        expect(answer.suggestions.length).toBeLessThanOrEqual(3);
        expect(answer.suggestions).toContain('swiss-international');
      },
    );
  });

  Scenario('every-choice-in-a-tool-schema-names-its-values-when-wrong', ({ Given, When, Then }) => {
    let choices: (Choice & { message: string })[] = [];
    Given("every tool's input schema", () => {});
    When('each field that accepts only a fixed set of values is given a value outside it', () => {
      const schemas = [
        ...allTools.map((t) => ({ name: t.id, schema: t.input, example: t.example })),
        // generate takes each generator's input as an open record, so their own schemas are swept too.
        ...[
          { name: 'colour', schema: ColourInput, example: { brand: '#0e8f8f', scheme: 'triadic' } },
          {
            name: 'spacing',
            schema: SpacingInput,
            example: { unit: 4, shape: 'linear', steps: 3 },
          },
          {
            name: 'directions',
            schema: DirectionsInput,
            example: { registers: ['calm'], medium: 'web' },
          },
          {
            name: 'combinations',
            schema: CombinationsInput,
            example: { facets: { time: ['dawn'] } },
          },
        ],
      ];
      choices = schemas.flatMap(({ name, schema, example }) =>
        fieldsOf(schema.toJSONSchema({ io: 'input' }), [], name).map((choice) => {
          const bad = typeof choice.values[0] === 'number' ? -987654 : 'zzz-not-a-value';
          // Valid siblings come from the example, so only this field is wrong.
          const parsed = schema.safeParse(withValue(example, choice.path, bad));
          const message = (parsed.error?.issues ?? [])
            .filter((i) => i.path.join('.') === choice.path.join('.'))
            .map((i) => i.message)
            .join('\n');
          return { ...choice, message };
        }),
      );
    });
    Then('each refusal names every value the field accepts', () => {
      const gaps = choices.flatMap((c) =>
        c.values
          .filter((v) => !c.message.includes(String(v)))
          .map((v) => `${c.name}.${c.path.join('.')} omits ${String(v)}`),
      );
      expect(choices.map((c) => `${c.name}.${c.path.join('.')}`)).toEqual(
        expect.arrayContaining(['ramp.stops', 'spacing.unit', 'colour.scheme', 'directions.count']),
      );
      expect(gaps).toEqual([]);
    });
  });

  Scenario('names-the-kind-of-an-entry-asked-for-under-another', ({ Given, When, Then }) => {
    let answer: Fetched;
    Given('the knowledge entry id "art-deco" asked for as a sector', () => {});
    When('it is fetched', () => {
      answer = fetch({ id: 'art-deco', kind: 'sector' });
    });
    Then('the answer says it is an aesthetic and suggests no other id', () => {
      expect(answer.message).toContain('aesthetic');
      expect(answer.suggestions).toEqual([]);
    });
  });

  Scenario('suggests-only-entries-of-the-kind-asked-for', ({ Given, When, Then }) => {
    let answer: Fetched;
    Given('the knowledge entry id "swiss-modern" asked for as a sector', () => {});
    When('it is fetched', () => {
      answer = fetch({ id: 'swiss-modern', kind: 'sector' });
    });
    Then('every suggested id is a sector', () => {
      for (const id of answer.suggestions) expect(fetch({ id, kind: 'sector' }).found).toBe(true);
    });
  });

  Scenario('suggests-close-entries-for-a-name-written-as-words', ({ Given, When, Then }) => {
    let answer: Fetched;
    Given('the knowledge entry id "Swiss Modern"', () => {});
    When('it is fetched', () => {
      answer = fetch({ id: 'Swiss Modern' });
    });
    Then('the close ids include swiss-international', () => {
      expect(answer.suggestions).toContain('swiss-international');
    });
  });

  Scenario('suggests-nothing-for-an-id-unlike-any', ({ Given, When, Then }) => {
    let answer: Fetched;
    Given('the knowledge entry id "zzzz"', () => {});
    When('it is fetched', () => {
      answer = fetch({ id: 'zzzz' });
    });
    Then('no id is suggested', () => {
      expect(answer.suggestions).toEqual([]);
    });
  });

  Scenario(
    'says-how-to-list-the-aesthetics-when-an-excluded-one-is-unknown',
    ({ Given, When, Then }) => {
      let message = '';
      Given('a generate call for directions excluding "swiss-modern"', () => {});
      When('it is refused', async () => {
        message = await refusalAsync(tool('generate'), {
          generator: 'directions',
          input: { registers: ['calm'], medium: 'web', exclude: ['swiss-modern'] },
        });
      });
      Then('the error says which knowledge-search call lists the aesthetics', () => {
        expect(message).toContain('knowledge-search {"kind":"aesthetic"}');
      });
    },
  );
});

interface Choice {
  name: string;
  path: (string | number)[];
  values: unknown[];
}

/** Every field of a JSON Schema, nested or in an array, that accepts only a fixed set of values. */
function fieldsOf(schema: unknown, path: (string | number)[], name: string): Choice[] {
  const values = fixedValues(schema);
  if (values) return [{ name, path, values }];
  const { properties, items } = schema as { properties?: object; items?: unknown };
  return [
    ...Object.entries(properties ?? {}).flatMap(([field, child]) =>
      fieldsOf(child, [...path, field], name),
    ),
    ...(items ? fieldsOf(items, [...path, 0], name) : []),
  ];
}

/** `value` with the field at `path` set to `bad`, making the objects and arrays on the way. */
function withValue(value: unknown, path: (string | number)[], bad: unknown): unknown {
  const [head, ...rest] = path;
  if (head === undefined) return bad;
  const copy = (
    typeof head === 'number' ? [...((value ?? []) as unknown[])] : { ...(value as object) }
  ) as Record<string | number, unknown>;
  copy[head] = withValue(copy[head], rest, bad);
  return copy;
}

/** The values a JSON Schema property accepts when it is a fixed set (enum, const or a union of them). */
function fixedValues(schema: unknown): unknown[] | undefined {
  const s = schema as { enum?: unknown[]; const?: unknown; anyOf?: unknown[] };
  if (s.enum) return s.enum;
  if ('const' in s) return [s.const];
  if (s.anyOf) {
    const parts = s.anyOf.map(fixedValues);
    if (parts.every(Boolean)) return parts.flat() as unknown[];
  }
  return undefined;
}
