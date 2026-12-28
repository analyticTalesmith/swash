// Steps adapted from the rule "Directions are a seeded draw from knowledge" of ../prism
// tests/features/start-stages.test.ts at e84c223: the draw runs through the generate tool's public run, over
// @swash/knowledge's shipped aesthetics, and the command line scenario runs the built local server.
import path from 'node:path';
import { describeFeature, loadFeature } from '@amiceli/vitest-cucumber';
import { shippedCorpus } from '@swash/knowledge';
import { expect } from 'vitest';
import { generateTool } from '../../src';
import type { GenerateAnswer } from '../../src/generate/schemas';
import { failure, makeProject, REPO, run, runCli } from '../support';

const feature = await loadFeature(path.join(REPO, 'specs/features/draw-directions.feature'));
const knowledge = shippedCorpus();
const EMPTY = makeProject();

const draw = (input: Record<string, unknown>) =>
  run<GenerateAnswer>(generateTool, { generator: 'directions', input }, EMPTY);

const aesthetic = (id: string) => {
  const found = knowledge.find((e) => e.kind === 'aesthetic' && e.id === id)?.aesthetic;
  if (!found) throw new Error(`no aesthetic ${id}`);
  return found;
};

describeFeature(feature, ({ Scenario }) => {
  let error: Error;
  let answer: GenerateAnswer;

  Scenario('draws-distinct-aesthetics-that-serve-the-brief', ({ When, Then, And }) => {
    When(
      'directions are drawn for the registers "luxurious" and "editorial", the medium "web" and the count 3',
      async () => {
        answer = await draw({ registers: ['luxurious', 'editorial'], medium: 'web', count: 3 });
      },
    );
    Then('there are 3 directions with different aesthetics', () => {
      const ids = (answer.directions ?? []).map((d) => d.aesthetic);
      expect(ids).toHaveLength(3);
      expect(new Set(ids).size).toBe(3);
      expect(answer.files).toEqual([]);
    });
    And('each aesthetic names the medium "web" and the register its direction gives', () => {
      for (const d of answer.directions ?? []) {
        const fields = aesthetic(d.aesthetic);
        expect(fields.media).toContain('web');
        expect(fields.registers).toContain(d.register);
        expect(['luxurious', 'editorial']).toContain(d.register);
      }
    });
    And('the registers "luxurious" and "editorial" are both served', () => {
      expect(new Set((answer.directions ?? []).map((d) => d.register))).toEqual(
        new Set(['luxurious', 'editorial']),
      );
    });
  });

  Scenario(
    'draws-only-aesthetics-that-name-every-register-when-enough-do',
    ({ When, Then, And }) => {
      const draws: GenerateAnswer[] = [];
      When(
        'directions are drawn for the registers "calm" and "technical", the medium "web" and the count 3 with each seed from 0 to 9',
        async () => {
          for (let seed = 0; seed < 10; seed++)
            draws.push(
              await draw({ registers: ['calm', 'technical'], medium: 'web', count: 3, seed }),
            );
        },
      );
      Then('every drawn aesthetic names both "calm" and "technical"', () => {
        for (const one of draws)
          for (const d of one.directions ?? [])
            expect(aesthetic(d.aesthetic).registers).toEqual(
              expect.arrayContaining(['calm', 'technical']),
            );
      });
      And('no draw has a note', () => {
        for (const one of draws) expect(one.notes).toEqual([]);
      });
    },
  );

  Scenario(
    'widens-to-fewer-registers-when-too-few-name-them-all-and-says-so',
    ({ When, Then, And }) => {
      When(
        'directions are drawn for the registers "bold" and "calm", the medium "web" and the count 3',
        async () => {
          answer = await draw({ registers: ['bold', 'calm'], medium: 'web', count: 3 });
        },
      );
      Then('there are 3 directions with different aesthetics', () => {
        const ids = (answer.directions ?? []).map((d) => d.aesthetic);
        expect(new Set(ids).size).toBe(3);
      });
      And('a note says the drawn aesthetics name 1 of the 2 registers', () => {
        expect(answer.notes.join(' ')).toMatch(/\b1 of the 2\b/);
      });
    },
  );

  Scenario('leaves-out-the-aesthetics-struck-as-wrong-for-the-product', ({ When, Then }) => {
    const drawn: string[] = [];
    When(
      'directions are drawn for the registers "calm" and "technical", the medium "web" and the count 3, excluding "cyanotype-blueprint" and "aurora-ui", with each seed from 0 to 9',
      async () => {
        for (let seed = 0; seed < 10; seed++) {
          const one = await draw({
            registers: ['calm', 'technical'],
            medium: 'web',
            count: 3,
            exclude: ['cyanotype-blueprint', 'aurora-ui'],
            seed,
          });
          drawn.push(...(one.directions ?? []).map((d) => d.aesthetic));
        }
      },
    );
    Then('no draw holds "cyanotype-blueprint" or "aurora-ui"', () => {
      expect(drawn).toHaveLength(30);
      expect(drawn).not.toContain('cyanotype-blueprint');
      expect(drawn).not.toContain('aurora-ui');
    });
  });

  Scenario('refuses-an-excluded-aesthetic-that-does-not-exist', ({ When, Then }) => {
    When(
      'directions are drawn for the register "calm", the medium "web" and the count 2, excluding "no-such-look"',
      async () => {
        error = await failure(
          draw({ registers: ['calm'], medium: 'web', count: 2, exclude: ['no-such-look'] }),
        );
      },
    );
    Then('it fails naming the field "exclude.0" and the id "no-such-look"', () => {
      expect(error.message).toContain('exclude.0');
      expect(error.message).toContain('no-such-look');
    });
  });

  Scenario(
    'gives-the-same-draw-for-the-same-seed-and-a-different-one-for-some-other-seed',
    ({ When, Then, And }) => {
      let second: GenerateAnswer;
      When(
        'directions are drawn twice for the register "playful", the medium "social-image" and the seed 4',
        async () => {
          answer = await draw({ registers: ['playful'], medium: 'social-image', seed: 4 });
          second = await draw({ registers: ['playful'], medium: 'social-image', seed: 4 });
        },
      );
      Then('both draws are the same', () => {
        expect(JSON.stringify(second)).toBe(JSON.stringify(answer));
      });
      And('some seed from 0 to 9 gives a different draw', async () => {
        const draws = new Set<string>();
        for (let seed = 0; seed < 10; seed++)
          draws.add(
            JSON.stringify(
              (await draw({ registers: ['playful'], medium: 'social-image', seed })).directions,
            ),
          );
        expect(draws.size).toBeGreaterThan(1);
      });
    },
  );

  Scenario('gives-nearby-seeds-different-first-picks', ({ When, Then, And }) => {
    const firsts: string[] = [];
    const seconds: string[] = [];
    When(
      'directions are drawn for the registers "calm" and "technical", the medium "web" and the count 3 with each seed from 0 to 9',
      async () => {
        for (let seed = 0; seed < 10; seed++) {
          const one = await draw({
            registers: ['calm', 'technical'],
            medium: 'web',
            count: 3,
            seed,
          });
          firsts.push(one.directions?.[0]?.aesthetic ?? '');
          seconds.push(one.directions?.[1]?.aesthetic ?? '');
        }
      },
    );
    Then('the first picks name at least 6 different aesthetics', () => {
      expect(new Set(firsts).size).toBeGreaterThanOrEqual(6);
    });
    And('the second picks name at least 4 different aesthetics', () => {
      expect(new Set(seconds).size).toBeGreaterThanOrEqual(4);
    });
  });

  Scenario('spreads-the-draw-across-colour-approaches', ({ When, Then }) => {
    const draws: GenerateAnswer[] = [];
    When(
      'directions are drawn for the register "bold", the medium "web", the count 3 and each seed from 0 to 9',
      async () => {
        for (let seed = 0; seed < 10; seed++)
          draws.push(await draw({ registers: ['bold'], medium: 'web', count: 3, seed }));
      },
    );
    Then(
      'each pick after the first brings a scheme type the earlier picks did not use, when any eligible aesthetic left does',
      () => {
        const eligible = knowledge
          .filter((e) => e.kind === 'aesthetic')
          .map((e) => e.id)
          .filter(
            (id) => aesthetic(id).registers.includes('bold') && aesthetic(id).media.includes('web'),
          );
        for (const one of draws) {
          const picks = (one.directions ?? []).map((d) => d.aesthetic);
          const seen = new Set<string>();
          picks.forEach((id, i) => {
            if (i > 0) {
              const bringsNew = (x: string) => aesthetic(x).schemeTypes.some((st) => !seen.has(st));
              const left = eligible.filter((x) => !picks.slice(0, i).includes(x));
              if (left.some(bringsNew)) expect(bringsNew(id)).toBe(true);
            }
            for (const st of aesthetic(id).schemeTypes) seen.add(st);
          });
        }
      },
    );
  });

  Scenario('adds-a-lens-the-aesthetic-pairs-with-when-asked', ({ When, Then }) => {
    When(
      'directions are drawn with lenses for the register "retro", the medium "web" and the count 3',
      async () => {
        answer = await draw({ registers: ['retro'], medium: 'web', count: 3, lens: true });
      },
    );
    Then('every lens given is one its aesthetic pairs with', () => {
      expect(answer.directions).toHaveLength(3);
      for (const d of answer.directions ?? [])
        if (d.lens !== undefined) expect(aesthetic(d.aesthetic).lenses).toContain(d.lens);
        else expect(aesthetic(d.aesthetic).lenses).toEqual([]);
    });
  });

  Scenario('refuses-a-draw-with-too-few-aesthetics', ({ When, Then }) => {
    When(
      'directions are drawn for the register "handmade", the medium "app", the count 3 and "hand-drawn-line" excluded',
      async () => {
        error = await failure(
          draw({ registers: ['handmade'], medium: 'app', count: 3, exclude: ['hand-drawn-line'] }),
        );
      },
    );
    Then(
      'it fails saying only 2 aesthetics name the register and the medium, and to ask for 2',
      () => {
        expect(error.message).toMatch(/^Only 2 aesthetics/);
        expect(error.message).toMatch(/ask for 2\b/);
      },
    );
  });

  Scenario('says-what-to-change-when-no-count-can-be-drawn', ({ When, Then }) => {
    When(
      'directions are drawn for the register "handmade", the medium "app", the count 2 and "hand-drawn-line" and "hand-block-print" excluded',
      async () => {
        error = await failure(
          draw({
            registers: ['handmade'],
            medium: 'app',
            count: 2,
            exclude: ['hand-drawn-line', 'hand-block-print'],
          }),
        );
      },
    );
    Then('it fails saying to choose other registers or another medium', () => {
      expect(error.message).toMatch(/other registers or another medium/);
      expect(error.message).not.toMatch(/or fewer/);
    });
  });

  Scenario('refuses-a-register-listed-twice', ({ When, Then }) => {
    When(
      'directions are drawn for the registers "calm" and "calm", the medium "web" and the count 2',
      async () => {
        error = await failure(draw({ registers: ['calm', 'calm'], medium: 'web', count: 2 }));
      },
    );
    Then('it fails naming the field "registers.1"', () => {
      expect(error.message).toContain('registers.1');
    });
  });

  Scenario('draws-directions-from-the-command-line', ({ When, Then }) => {
    let output = { status: 0 as number | null, stdout: '' };
    When(
      '"swash-local generate --input {\\"generator\\":\\"directions\\",\\"input\\":{\\"registers\\":[\\"calm\\"],\\"medium\\":\\"web\\",\\"count\\":2}}" runs in a project',
      () => {
        output = runCli(makeProject(), [
          'generate',
          '--input',
          '{"generator":"directions","input":{"registers":["calm"],"medium":"web","count":2}}',
        ]);
      },
    );
    Then('it exits with 0 and prints two aesthetics', () => {
      expect(output.status).toBe(0);
      expect((JSON.parse(output.stdout) as GenerateAnswer).directions).toHaveLength(2);
    });
  });
});
