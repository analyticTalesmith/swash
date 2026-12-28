// Steps adapted from ../prism tests/features/generate-tokens.test.ts at e84c223: the generators run through the
// generate tool's public run, in an empty project unless a scenario gives one; the contrast scenarios run the
// engine's contrast tool, and the command line and server scenarios the built local server.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describeFeature, loadFeature } from '@amiceli/vitest-cucumber';
import { contrastTool } from '@swash/engine';
import { converter, formatHex, oklch, parse, wcagContrast } from 'culori';
import { expect } from 'vitest';
import { loadShippedRules } from '@swash/design';
import type { z } from 'zod';
import { applyTool, generateTool } from '../../src';
import { colour as colourGenerator } from '../../src/generate/colour';
import { ColourInput, type GenerateAnswer } from '../../src/generate/schemas';
import {
  callServer,
  checkAt,
  failure,
  makeProject,
  projectAt,
  read,
  REPO,
  run,
  runCli,
  writeFiles,
} from '../support';

const feature = await loadFeature(path.join(REPO, 'specs/features/generate-tokens.feature'));
const EMPTY = makeProject();

const ROLES = [
  'ground',
  'surface',
  'surface-raised',
  'ink',
  'ink-muted',
  'border',
  'border-control',
  'primary',
  'on-primary',
  'primary-text',
  'accent',
  'on-accent',
  'success',
  'on-success',
  'success-text',
  'warning',
  'on-warning',
  'warning-text',
  'danger',
  'on-danger',
  'danger-text',
  'info',
  'on-info',
  'info-text',
];
const SEMANTIC = ['success', 'warning', 'danger', 'info'];
// The semantic colors' text shades are the ones read as text on the grounds; their fills carry an `on-` color.
const TEXT = ['ink', 'ink-muted', 'primary-text', ...SEMANTIC.map((meaning) => `${meaning}-text`)];
const GROUNDS = ['ground', 'surface', 'surface-raised'];
const SCHEMES = [
  'monochrome',
  'black-and-white',
  'analogous',
  'complementary',
  'split-complementary',
  'triadic',
  'neutral-with-accent',
  'dark-with-accent',
  'polychrome',
];

interface OklchValue {
  colorSpace: string;
  components: [number, number, number];
}

type GenerateRequest = { generator: string; input: Record<string, unknown>; write?: boolean };
const gen = (request: GenerateRequest, root = EMPTY) =>
  run<GenerateAnswer>(generateTool, request, root);

// The sweep runs about a thousand palettes, so it calls the colour generator itself with the shipped floors: the
// tool around it reads the rules on every call, which would take seconds.
const shipped = await loadShippedRules();
const shippedParam = (id: string, name: string) =>
  Number(shipped.find((rule) => rule.record.id === id)?.record.params[name]);
const sweep = (input: z.output<typeof ColourInput>) =>
  colourGenerator(
    input,
    shippedParam('text-contrast-minimum', 'normalRatio'),
    shippedParam('non-text-contrast-minimum', 'minimumRatio'),
  );

type ContrastAnswer = {
  feasibility: { reachable: boolean; maxRatio: number; hint: string | null };
  fix?: { fixedValue: string; reached: boolean };
};
const fix = (fg: string, bg: string, target = 'wcag-4.5') =>
  contrastTool.run(contrastTool.input.parse({ fg, bg, fix: 'fg', target })) as ContrastAnswer;

function file(answer: GenerateAnswer, name: string): Record<string, unknown> {
  const found = answer.files.find((f) => f.path === name);
  if (!found) throw new Error(`no file ${name}`);
  return found.tokens;
}

function palette(answer: GenerateAnswer, name: string): Record<string, { $value: OklchValue }> {
  return (file(answer, name) as { color: Record<string, { $value: OklchValue }> }).color;
}

/** A token's colour as OKLCH, whether it was written in OKLCH or, for a kept brand colour, in sRGB. */
function colour(value: OklchValue) {
  const [a, b, c] = value.components;
  if (value.colorSpace === 'srgb') {
    const converted = oklch({ mode: 'rgb', r: a, g: b, b: c });
    return { mode: 'oklch' as const, l: converted.l, c: converted.c, h: converted.h ?? 0 };
  }
  return { mode: 'oklch' as const, l: a, c: b, h: c };
}

/** Whether a colour is inside sRGB, allowing only floating-point noise. */
function inSrgb(value: ReturnType<typeof colour>): boolean {
  const rgb = converter('rgb')(value);
  return [rgb.r, rgb.g, rgb.b].every((x) => x >= -1e-9 && x <= 1 + 1e-9);
}

function role(answer: GenerateAnswer, name: string, key: string) {
  const token = palette(answer, name)[key];
  if (!token) throw new Error(`no role ${key} in ${name}`);
  return colour(token.$value);
}

const ratio = (a: ReturnType<typeof colour>, b: ReturnType<typeof colour>) => wcagContrast(a, b);

function pairs(): [string, string, string][] {
  const list: [string, string, string][] = [];
  for (const name of ['color.json', 'themes/dark/color.json']) {
    for (const text of TEXT) for (const ground of GROUNDS) list.push([name, text, ground]);
    list.push([name, 'on-primary', 'primary'], [name, 'on-accent', 'accent']);
    for (const meaning of SEMANTIC) list.push([name, `on-${meaning}`, meaning]);
  }
  return list;
}

function hueDistance(a: number, b: number): number {
  const d = Math.abs(a - b) % 360;
  return d > 180 ? 360 - d : d;
}

/** The semantic families' centers and bands, as the card gives them (ThemeWorks', with danger kept crimson). */
const FAMILY: Record<string, { center: number; range: number }> = {
  success: { center: 145, range: 18 },
  warning: { center: 88, range: 12 },
  danger: { center: 22, range: 8 },
  info: { center: 230, range: 22 },
};
const BRANDS = { orange: '#f97316', blue: '#3b82f6', green: '#16a34a' };
const PALETTES = ['color.json', 'themes/dark/color.json'];

const raised = (to: number) => ({
  'design/swash.json': '{}',
  'design/rules/text-contrast-minimum.yaml': `id: text-contrast-minimum\nparams:\n  normalRatio: ${to}\n`,
});

describeFeature(
  feature,
  ({ Scenario, ScenarioOutline, Rule }) => {
    let answer: GenerateAnswer;
    let error: Error;
    let root = '';

    Scenario('makes-light-and-dark-palettes-with-every-role', ({ When, Then }) => {
      When(
        'the colour generator runs with the brand "#0e8f8f" and the scheme "complementary"',
        async () => {
          answer = await gen({
            generator: 'colour',
            input: { brand: '#0e8f8f', scheme: 'complementary' },
          });
        },
      );
      Then(
        'it returns "color.json" (light, the main theme by default) and "themes/dark/color.json", each with the roles ground, surface, surface-raised, ink, ink-muted, border, border-control, primary, on-primary, primary-text, accent, on-accent, success, on-success, success-text, warning, on-warning, warning-text, danger, on-danger, danger-text, info, on-info and info-text',
        () => {
          expect(answer.files.map((f) => f.path)).toEqual(['color.json', 'themes/dark/color.json']);
          for (const name of ['color.json', 'themes/dark/color.json'])
            expect(Object.keys(palette(answer, name)).sort()).toEqual([...ROLES].sort());
        },
      );
    });

    Scenario('gives-controls-an-edge-that-meets-three-to-one', ({ Given, When, Then }) => {
      const brands = ['#0e8f8f', '#f2c21b', '#7a3cff', '#fdfde8', '#101010'];
      const results: GenerateAnswer[] = [];
      Given('a brief and a brand color', () => {});
      When('the colour system is generated', async () => {
        for (const brand of brands)
          for (const scheme of SCHEMES)
            results.push(await gen({ generator: 'colour', input: { brand, scheme } }));
      });
      Then(
        'it holds a control-edge color at 3:1 or more against each surface a control sits on, in light and dark, beside a lighter divider color',
        () => {
          for (const result of results)
            for (const name of ['color.json', 'themes/dark/color.json']) {
              expect(Object.keys(palette(result, name))).toContain('border-control');
              const edge = role(result, name, 'border-control');
              const ground = role(result, name, 'ground');
              for (const bg of GROUNDS)
                expect(ratio(edge, role(result, name, bg))).toBeGreaterThanOrEqual(3);
              expect(ratio(role(result, name, 'border'), ground)).toBeLessThan(ratio(edge, ground));
            }
        },
      );
    });

    Scenario('keeps-the-brand-colour-exactly-as-the-light-primary', ({ When, Then, And }) => {
      When(
        'the colour generator runs with the brand "#f2c21b" and the scheme "monochrome"',
        async () => {
          answer = await gen({
            generator: 'colour',
            input: { brand: '#f2c21b', scheme: 'monochrome' },
          });
        },
      );
      Then('the light "primary" is the brand colour "#f2c21b"', () => {
        expect(formatHex(role(answer, 'color.json', 'primary'))).toBe('#f2c21b');
      });
      And(
        'the light "primary-text" is darker than the brand colour, because the brand colour is too light to read on the ground',
        () => {
          expect(role(answer, 'color.json', 'primary-text').l).toBeLessThan(
            role(answer, 'color.json', 'primary').l,
          );
        },
      );
    });

    Scenario(
      'meets-the-contrast-floor-by-construction-for-any-brand-colour-and-scheme',
      ({ When, Then, And }) => {
        const failures: string[] = [];
        const outside: string[] = [];
        const hidden: string[] = [];
        When(
          'the colour generator runs for 60 brand colours across the hue circle, every scheme and two seeds',
          async () => {
            for (let i = 0; i < 60; i++) {
              const brand = formatHex({
                mode: 'oklch',
                l: [0.35, 0.55, 0.75, 0.9][i % 4] ?? 0.55,
                c: [0.04, 0.12, 0.2][i % 3] ?? 0.12,
                h: i * 6,
              });
              for (const scheme of SCHEMES)
                for (const seed of [0, 7]) {
                  const result = sweep(ColourInput.parse({ brand, scheme, seed }));
                  for (const [name, fg, bg] of pairs()) {
                    const value = ratio(role(result, name, fg), role(result, name, bg));
                    if (value < 4.5)
                      failures.push(`${brand} ${scheme} ${seed} ${name} ${fg}/${bg} ${value}`);
                  }
                  for (const row of result.report)
                    if (row.ratio < row.floor)
                      failures.push(`report ${brand} ${JSON.stringify(row)}`);
                  for (const name of ['color.json', 'themes/dark/color.json']) {
                    for (const key of ROLES)
                      if (!inSrgb(role(result, name, key)))
                        outside.push(`${brand} ${scheme} ${name} ${key}`);
                    const fills = [
                      ...(name === 'color.json' ? ['accent'] : ['primary', 'accent']),
                      'success',
                      'danger',
                      'info',
                    ];
                    for (const fill of fills) {
                      const value = ratio(role(result, name, fill), role(result, name, 'ground'));
                      if (value < 3)
                        hidden.push(`${brand} ${scheme} ${seed} ${name} ${fill} ${value}`);
                    }
                  }
                }
            }
          },
        );
        Then('every pair in every contrast report meets the effective normal text ratio', () => {
          expect(failures.slice(0, 10)).toEqual([]);
        });
        And('every colour sits inside sRGB after rounding', () => {
          expect(outside.slice(0, 10)).toEqual([]);
        });
        And(
          'the dark primary and both accents meet the non-text ratio against their ground',
          () => {
            expect(hidden.slice(0, 10)).toEqual([]);
          },
        );
      },
    );

    Scenario(
      'keeps-the-brand-exactly-at-the-edge-of-the-gamut-and-says-when-it-cannot-stand-out',
      ({ When, Then, And }) => {
        const brands = ['#00ff00', '#006666', '#0088ff', '#0000ff', '#ff00ff', '#ffffff'];
        const answers = new Map<string, GenerateAnswer>();
        When(
          'the colour generator runs with each of the brands "#00ff00", "#006666", "#0088ff", "#0000ff", "#ff00ff" and "#ffffff"',
          async () => {
            for (const brand of brands)
              answers.set(
                brand,
                await gen({ generator: 'colour', input: { brand, scheme: 'monochrome' } }),
              );
          },
        );
        Then('each light "primary" gives back its brand\'s exact hex', () => {
          for (const brand of brands) {
            const result = answers.get(brand);
            if (!result) throw new Error(brand);
            expect(formatHex(role(result, 'color.json', 'primary')), brand).toBe(brand);
          }
        });
        And('for "#ffffff" the notes say the primary cannot stand out on the light ground', () => {
          expect(answers.get('#ffffff')?.notes.join(' ')).toMatch(/primary/);
          expect(answers.get('#0088ff')?.notes.join(' ')).not.toMatch(/primary/);
        });
      },
    );

    Scenario('reaches-the-schemes-hues-on-both-sides-of-the-brand', ({ When, Then }) => {
      const offsets: number[] = [];
      When(
        'the colour generator runs with the brand "#d9261c", the scheme "triadic" and the seeds 0 to 9',
        async () => {
          const brand = oklch(parse('#d9261c'))?.h ?? 0;
          for (let seed = 0; seed < 10; seed++) {
            const result = await gen({
              generator: 'colour',
              input: { brand: '#d9261c', scheme: 'triadic', seed },
            });
            const signed = ((role(result, 'color.json', 'accent').h - brand + 540) % 360) - 180;
            offsets.push(signed);
          }
        },
      );
      Then(
        'some accents sit about 120 degrees one way round the hue circle and some about 120 degrees the other way',
        () => {
          expect(offsets.some((d) => d > 90 && d < 150)).toBe(true);
          expect(offsets.some((d) => d < -90 && d > -150)).toBe(true);
        },
      );
    });

    Scenario(
      'darkens-the-light-levels-for-dark-with-accent-without-changing-their-order',
      ({ When, Then, And }) => {
        let mono: GenerateAnswer;
        When(
          'the colour generator runs with the brand "#0e8f8f" and the schemes "monochrome" and "dark-with-accent"',
          async () => {
            mono = await gen({
              generator: 'colour',
              input: { brand: '#0e8f8f', scheme: 'monochrome' },
            });
            answer = await gen({
              generator: 'colour',
              input: { brand: '#0e8f8f', scheme: 'dark-with-accent' },
            });
          },
        );
        Then(
          'the dark-with-accent light ground, surface and surface-raised keep the monochrome order',
          () => {
            const levels = (a: GenerateAnswer) =>
              GROUNDS.map((key) => role(a, 'color.json', key).l);
            const [mg, ms, mr] = levels(mono);
            const [g, s, r] = levels(answer);
            expect(Math.sign((g ?? 0) - (s ?? 0))).toBe(Math.sign((mg ?? 0) - (ms ?? 0)));
            expect(Math.sign((s ?? 0) - (r ?? 0))).toBe(Math.sign((ms ?? 0) - (mr ?? 0)));
          },
        );
        And('its light ground is darker than the monochrome one', () => {
          expect(role(answer, 'color.json', 'ground').l).toBeLessThan(
            role(mono, 'color.json', 'ground').l,
          );
        });
      },
    );

    Scenario(
      'builds-to-a-stricter-floor-when-the-project-raises-it',
      ({ Given, When, Then, And }) => {
        Given('a project whose rule layer raises "text-contrast-minimum" normalRatio to 7', () => {
          root = makeProject(raised(7));
        });
        When(
          'the colour generator runs for that project with the brand "#0e8f8f" and the scheme "analogous"',
          async () => {
            answer = await gen(
              {
                generator: 'colour',
                input: { brand: '#0e8f8f', scheme: 'analogous' },
              },
              root,
            );
          },
        );
        Then('every pair in the contrast report meets 7', () => {
          expect(answer.report.length).toBeGreaterThan(0);
          for (const row of answer.report) expect(row.floor).toBe(7);
          for (const [name, fg, bg] of pairs())
            expect(ratio(role(answer, name, fg), role(answer, name, bg))).toBeGreaterThanOrEqual(7);
        });
        And(
          'the notes say the primary moved, because no text colour reaches 7 on the brand colour',
          () => {
            expect(answer.notes.join(' ')).toMatch(/primary/);
          },
        );
      },
    );

    Scenario('gives-the-same-bytes-for-the-same-input-and-seed', ({ When, Then, And }) => {
      let second: GenerateAnswer;
      When(
        'the colour generator runs twice with the brand "#5b8def", the scheme "triadic" and the seed 3',
        async () => {
          const request = {
            generator: 'colour' as const,
            input: { brand: '#5b8def', scheme: 'triadic', seed: 3 },
          };
          answer = await gen(request);
          second = await gen(request);
        },
      );
      Then('both answers are byte-identical', () => {
        expect(JSON.stringify(second)).toBe(JSON.stringify(answer));
      });
      And('a run with the seeds 0 to 9 gives more than one accent', async () => {
        const accents = new Set<string>();
        for (let seed = 0; seed < 10; seed++) {
          const result = await gen({
            generator: 'colour',
            input: { brand: '#5b8def', scheme: 'triadic', seed },
          });
          accents.add(formatHex(role(result, 'color.json', 'accent')));
        }
        expect(accents.size).toBeGreaterThan(1);
      });
    });

    ScenarioOutline('places-the-accent-by-the-scheme', ({ When, Then }, variables) => {
      const vars = (key: string): string => String((variables as Record<string, unknown>)[key]);
      When(
        'the colour generator runs with the brand "#d9261c" and the scheme "<scheme>"',
        async () => {
          answer = await gen({
            generator: 'colour',
            input: { brand: '#d9261c', scheme: vars('scheme') },
          });
        },
      );
      Then("the light accent's hue is <relation> the brand hue", () => {
        const brand = oklch(parse('#d9261c'));
        const accent = role(answer, 'color.json', 'accent');
        const d = hueDistance(accent.h, brand?.h ?? 0);
        const [low, high] = {
          'within 10 degrees of': [0, 10],
          '15 to 60 degrees from': [15, 60],
          '160 to 200 degrees from': [160, 180],
        }[vars('relation')] ?? [0, 0];
        expect(d).toBeGreaterThanOrEqual(low ?? 0);
        expect(d).toBeLessThanOrEqual(high ?? 0);
      });
    });

    Scenario('designs-the-dark-palette-per-surface', ({ When, Then, And }) => {
      When(
        'the colour generator runs with the brand "#0e8f8f" and the scheme "complementary"',
        async () => {
          answer = await gen({
            generator: 'colour',
            input: { brand: '#0e8f8f', scheme: 'complementary' },
          });
        },
      );
      Then('the dark ground is near black and tinted toward the brand hue', () => {
        const ground = role(answer, 'themes/dark/color.json', 'ground');
        const brand = oklch(parse('#0e8f8f'));
        expect(ground.l).toBeLessThan(0.25);
        expect(ground.c).toBeGreaterThan(0);
        expect(hueDistance(ground.h, brand?.h ?? 0)).toBeLessThan(30);
      });
      And('the dark ground, surface and surface-raised rise in lightness in that order', () => {
        const [g, s, r] = GROUNDS.map((key) => role(answer, 'themes/dark/color.json', key).l);
        expect(g).toBeLessThan(s ?? 0);
        expect(s).toBeLessThan(r ?? 0);
      });
      And('the dark ink is lighter than the ground but not pure white', () => {
        const ink = role(answer, 'themes/dark/color.json', 'ink');
        expect(ink.l).toBeGreaterThan(role(answer, 'themes/dark/color.json', 'ground').l);
        expect(formatHex(ink)).not.toBe('#ffffff');
      });
    });

    Scenario(
      'keeps-neutrals-grey-for-a-grey-brand-and-status-colours-recognisable',
      ({ When, Then, And }) => {
        When(
          'the colour generator runs with the brand "#808080" and the scheme "complementary"',
          async () => {
            answer = await gen({
              generator: 'colour',
              input: { brand: '#808080', scheme: 'complementary' },
            });
          },
        );
        Then('the light and dark grounds have no chroma', () => {
          for (const name of ['color.json', 'themes/dark/color.json'])
            expect(role(answer, name, 'ground').c).toBe(0);
        });
        And(
          'in both palettes the status colours keep their chroma and stop well short of white and black',
          () => {
            for (const name of ['color.json', 'themes/dark/color.json'])
              for (const status of ['success', 'warning', 'danger']) {
                const value = role(answer, name, status);
                expect(value.c).toBeGreaterThan(0.08);
                expect(value.l).toBeGreaterThan(0.3);
                expect(value.l).toBeLessThan(0.85);
              }
          },
        );
      },
    );

    Scenario(
      'changes-a-foregrounds-lightness-just-enough-to-meet-the-floor',
      ({ When, Then, And }) => {
        let fixed = '';
        When('the contrast tool fixes the foreground "#7a9fd6" on the background "#ffffff"', () => {
          fixed = fix('#7a9fd6', '#ffffff').fix?.fixedValue ?? '';
        });
        Then('the new foreground keeps the hue and meets 4.5 on the background', () => {
          const before = oklch(parse('#7a9fd6'));
          const after = oklch(parse(fixed));
          expect(hueDistance(after?.h ?? 0, before?.h ?? 0)).toBeLessThan(3);
          expect(wcagContrast(fixed, '#ffffff')).toBeGreaterThanOrEqual(4.5);
        });
        And('making it any lighter by a step would fall below 4.5', () => {
          const after = oklch(parse(fixed));
          if (!after) throw new Error('no colour');
          expect(wcagContrast({ ...after, l: after.l + 0.01 }, '#ffffff')).toBeLessThan(4.5);
        });
      },
    );

    Scenario('leaves-a-foreground-that-already-meets-the-floor-unchanged', ({ When, Then }) => {
      let fixed = '';
      When('the contrast tool fixes the foreground "#1f4fa8" on the background "#ffffff"', () => {
        fixed = fix('#1f4fa8', '#ffffff').fix?.fixedValue ?? '';
      });
      Then('the foreground is unchanged', () => {
        expect(fixed).toBe('#1f4fa8');
      });
    });

    Scenario('refuses-a-floor-no-lightness-can-meet', ({ When, Then }) => {
      let answer: ContrastAnswer;
      When(
        'the contrast tool fixes the foreground "#888888" on the background "#777777" to the target "wcag-7"',
        () => {
          answer = fix('#888888', '#777777', 'wcag-7');
        },
      );
      Then('it says no foreground can reach 7 on "#777777"', () => {
        expect(answer.feasibility.reachable).toBe(false);
        expect(answer.feasibility.maxRatio).toBeLessThan(7);
        expect(answer.fix?.reached).not.toBe(true);
      });
    });

    ScenarioOutline('builds-a-spacing-scale', ({ When, Then }, variables) => {
      const vars = (key: string): string => String((variables as Record<string, unknown>)[key]);
      When(
        'the spacing generator runs with the unit <unit>, the shape "<shape>" and <steps> steps',
        async () => {
          answer = await gen({
            generator: 'spacing',
            input: {
              unit: Number(vars('unit')),
              shape: vars('shape'),
              steps: Number(vars('steps')),
            },
          });
        },
      );
      Then('the space tokens are <values>', () => {
        const space = (
          file(answer, 'space.json') as {
            space: Record<string, { $value: { value: number; unit: string } }>;
          }
        ).space;
        expect(
          Object.values(space)
            .map((t) => `${t.$value.value}${t.$value.unit}`)
            .join(', '),
        ).toBe(vars('values'));
        expect(Object.keys(space)).toEqual(Object.keys(space).map((_, i) => String(i + 1)));
      });
    });

    const BAD: Record<string, GenerateRequest> = {
      'the brand "teal"': { generator: 'colour', input: { brand: 'teal', scheme: 'analogous' } },
      'the scheme "rainbow"': {
        generator: 'colour',
        input: { brand: '#0e8f8f', scheme: 'rainbow' },
      },
      'the unit 5': { generator: 'spacing', input: { unit: 5, shape: 'linear', steps: 3 } },
      'an unknown generator "gradient"': { generator: 'gradient', input: {} },
    };

    ScenarioOutline(
      'refuses-an-input-outside-its-lists-and-ranges-naming-the-field',
      ({ When, Then }, variables) => {
        const vars = (key: string): string => String((variables as Record<string, unknown>)[key]);
        When('the "<generator>" generator runs with <input>', async () => {
          const request = BAD[vars('input')];
          if (!request) throw new Error(`no input ${vars('input')}`);
          error = await failure(gen(request));
        });
        Then('it fails naming the field "<field>"', () => {
          expect(error.message).toContain(vars('field'));
        });
      },
    );

    Rule('Generated tokens drop into a project', ({ RuleScenario }) => {
      RuleScenario('generated-tokens-validate-and-project-to-css', ({ Given, When, Then, And }) => {
        Given('a project', () => {
          root = makeProject({ 'design/swash.json': '{}' });
        });
        When(
          "the colour and spacing generators' light files are placed in its design/tokens folder",
          async () => {
            const answers = [
              await gen({ generator: 'colour', input: { brand: '#0e8f8f', scheme: 'triadic' } }),
              await gen({ generator: 'spacing', input: { unit: 4, shape: 'geometric', steps: 8 } }),
            ];
            for (const result of answers)
              for (const f of result.files)
                writeFiles(root, {
                  [`design/tokens/${f.path}`]: JSON.stringify(f.tokens, null, 2),
                });
          },
        );
        Then('the project checks with no problem in the design folder', async () => {
          await projectAt(root);
          const verdict = await checkAt(root);
          expect(verdict.findings.filter((f) => f.ruleId === 'generated-files-current')).toEqual(
            [],
          );
        });
        And('the tokens project to CSS', () => {
          expect(readFileSync(path.join(root, 'design/css/color.css'), 'utf8')).toContain(
            '--color-primary:',
          );
          expect(readFileSync(path.join(root, 'design/css/space.css'), 'utf8')).toContain(
            '--space-1:',
          );
        });
      });

      RuleScenario(
        'writes-a-proposal-under-design-work-only-when-asked',
        ({ Given, When, Then, And }) => {
          Given('a project', () => {
            root = makeProject({ 'design/swash.json': '{}' });
          });
          When('the spacing generator runs with write for that project', async () => {
            answer = await gen(
              { generator: 'spacing', input: { unit: 4, shape: 'linear', steps: 3 }, write: true },
              root,
            );
          });
          Then('"design/work/spacing-0/tokens/space.json" holds the returned tokens', () => {
            const written = JSON.parse(
              readFileSync(path.join(root, 'design/work/spacing-0/tokens/space.json'), 'utf8'),
            ) as unknown;
            expect(written).toEqual(file(answer, 'space.json'));
          });
          And(
            'a second run with a different unit is refused because the file differs',
            async () => {
              error = await failure(
                gen(
                  {
                    generator: 'spacing',
                    input: { unit: 8, shape: 'linear', steps: 3 },
                    write: true,
                  },
                  root,
                ),
              );
              expect(error.message).toContain('design/work/spacing-0/tokens/space.json');
            },
          );
        },
      );

      RuleScenario(
        'writes-a-proposal-apply-takes-in-a-project-with-no-design-folder',
        ({ Given, When, Then, And }) => {
          Given('a project with no design folder', () => {
            root = makeProject();
          });
          When('the colour generator runs with write for that project', async () => {
            await gen(
              {
                generator: 'colour',
                input: { brand: '#0e8f8f', scheme: 'analogous' },
                write: true,
              },
              root,
            );
          });
          Then('"design/swash.json" holds "{}"', () => {
            expect(JSON.parse(read(root, 'design/swash.json'))).toEqual({});
          });
          And(
            'applying "colour-0" with a decision note writes "design/tokens/color.json"',
            async () => {
              const applied = await run<{ written: string[] }>(
                applyTool(() => new Date(2026, 11, 12)),
                {
                  proposal: 'colour-0',
                  note: {
                    id: 'teal-palette',
                    decision: 'Use the teal palette.',
                    reasonType: 'preference',
                    why: 'The person chose it.',
                  },
                },
                root,
              );
              expect(applied.written).toContain('design/tokens/color.json');
            },
          );
        },
      );

      RuleScenario('generates-from-the-command-line', ({ Given, When, Then }) => {
        let output = { status: 0 as number | null, stdout: '' };
        Given('a project', () => {
          root = makeProject();
        });
        When(
          '"swash-local generate --input {\\"generator\\":\\"spacing\\",\\"input\\":{\\"unit\\":4,\\"shape\\":\\"linear\\",\\"steps\\":3}}" runs in it',
          () => {
            output = runCli(root, [
              'generate',
              '--input',
              '{"generator":"spacing","input":{"unit":4,"shape":"linear","steps":3}}',
            ]);
          },
        );
        Then('it exits with 0 and prints the three space tokens', () => {
          expect(output.status).toBe(0);
          const space = (
            file(JSON.parse(output.stdout) as GenerateAnswer, 'space.json') as {
              space: Record<string, unknown>;
            }
          ).space;
          expect(Object.keys(space)).toEqual(['1', '2', '3']);
        });
      });

      RuleScenario('generates-through-the-servers-generate-tool', ({ Given, When, Then }) => {
        let content: unknown;
        Given('the built local server started in a project', () => {
          root = makeProject();
        });
        When(
          'a client calls "generate" with the generator "colour" and the brand "#0e8f8f"',
          async () => {
            content = (
              await callServer(root, 'generate', {
                generator: 'colour',
                input: { brand: '#0e8f8f', scheme: 'analogous' },
              })
            ).structuredContent;
          },
        );
        Then("every pair in the result's contrast report meets its floor", () => {
          const report = (content as GenerateAnswer).report;
          expect(report.length).toBeGreaterThan(0);
          for (const row of report) expect(row.ratio).toBeGreaterThanOrEqual(row.floor);
        });
      });
    });

    Rule('Semantic colors keep one meaning each, apart from the brand', ({ RuleScenario }) => {
      const answers = new Map<string, GenerateAnswer>();
      const colourRun = (brand: string, semantic?: Record<string, unknown>) =>
        gen({
          generator: 'colour',
          input: { brand, scheme: 'monochrome', ...(semantic ? { semantic } : {}) },
        });

      RuleScenario('makes-the-four-core-semantic-colors', ({ Given, When, Then }) => {
        Given('a brand color and no other colors', () => {});
        When("the generate tool makes the system's colors", async () => {
          for (const brand of Object.values(BRANDS)) answers.set(brand, await colourRun(brand));
        });
        Then(
          'it makes success, warning, danger and info, each with a light and a dark value and an "on" color, and reports the contrast of each',
          () => {
            for (const [brand, result] of answers)
              for (const name of PALETTES) {
                const palette = name === 'color.json' ? 'light' : 'dark';
                for (const meaning of SEMANTIC) {
                  const value = role(result, name, meaning);
                  const on = role(result, name, `on-${meaning}`);
                  const rows = result.report.filter(
                    (row) =>
                      row.palette === palette &&
                      (row.foreground === `${meaning}-text` || row.foreground === `on-${meaning}`),
                  );
                  expect(
                    rows.map((row) => `${row.foreground}/${row.background}`).sort(),
                    brand,
                  ).toEqual(
                    [
                      `${meaning}-text/ground`,
                      `${meaning}-text/surface`,
                      `${meaning}-text/surface-raised`,
                      `on-${meaning}/${meaning}`,
                    ].sort(),
                  );
                  for (const row of rows)
                    expect(row.ratio, `${brand} ${row.foreground}`).toBeGreaterThanOrEqual(
                      row.floor,
                    );
                  expect(ratio(on, value), `${brand} ${name} on-${meaning}`).toBeGreaterThanOrEqual(
                    4.5,
                  );
                }
              }
          },
        );
      });

      RuleScenario('moves-a-semantic-color-away-from-a-brand-near-it', ({ Given, When, Then }) => {
        // The red-orange of the scenario, then the card's orange and green brands, and a pink brand whose
        // analogous accent sits on danger's other side, so moving away from one must not land on the other.
        const cases = [
          { brand: '#e5432b', scheme: 'monochrome', meaning: 'danger' },
          { brand: BRANDS.orange, scheme: 'monochrome', meaning: 'danger' },
          { brand: BRANDS.green, scheme: 'monochrome', meaning: 'success' },
          { brand: '#db2777', scheme: 'analogous', meaning: 'danger' },
        ];
        const results = new Map<string, GenerateAnswer>();
        Given('a red-orange brand color that collides with the danger family', () => {
          const hue = oklch(parse('#e5432b'))?.h ?? 0;
          expect(hueDistance(hue, FAMILY.danger!.center)).toBeLessThan(FAMILY.danger!.range + 5);
        });
        When("the generate tool makes the system's colors", async () => {
          for (const { brand, scheme } of cases)
            results.set(brand, await gen({ generator: 'colour', input: { brand, scheme } }));
        });
        Then(
          'danger moves to the far edge of its family, away from the brand, stays a crimson red, and the report names the move',
          () => {
            for (const { brand, meaning } of cases) {
              const result = results.get(brand)!;
              const brandHue = oklch(parse(brand))?.h ?? 0;
              const { center, range } = FAMILY[meaning]!;
              for (const name of PALETTES) {
                const moved = role(result, name, meaning);
                expect(hueDistance(moved.h, center), `${brand} ${name}`).toBeCloseTo(range, 0);
                expect(hueDistance(moved.h, brandHue), `${brand} ${name}`).toBeGreaterThan(
                  hueDistance(center, brandHue),
                );
              }
              const moves = result.notes.filter((note) => note.startsWith(`${meaning} moved`));
              expect(moves, brand).toHaveLength(1);
              expect(moves[0]).toMatch(/away from the brand/);
            }
          },
        );
      });

      RuleScenario(
        'gives-each-semantic-color-a-vivid-fill-and-a-text-shade',
        ({ Given, When, Then }) => {
          const results = new Map<string, GenerateAnswer>();
          Given('an orange, a blue and a green brand color', () => {});
          When("the generate tool makes the system's colors", async () => {
            for (const brand of Object.values(BRANDS)) results.set(brand, await colourRun(brand));
          });
          Then(
            'each semantic color has a fill with its "on" color and a text shade that meets the text floor on the backgrounds, danger\'s fill is a crimson red that stands out from the ground, and warning\'s fill is a yellow with dark text',
            () => {
              for (const [brand, result] of results)
                for (const name of PALETTES) {
                  const at = `${brand} ${name}`;
                  for (const meaning of SEMANTIC) {
                    const fill = role(result, name, meaning);
                    expect(
                      ratio(role(result, name, `on-${meaning}`), fill),
                      at,
                    ).toBeGreaterThanOrEqual(4.5);
                    for (const ground of GROUNDS)
                      expect(
                        ratio(role(result, name, `${meaning}-text`), role(result, name, ground)),
                        `${at} ${meaning}-text`,
                      ).toBeGreaterThanOrEqual(4.5);
                  }
                  const danger = role(result, name, 'danger');
                  // Crimson: in danger's band, and vivid (a muted red reads as rose or as disabled).
                  expect(hueDistance(danger.h, FAMILY.danger!.center), at).toBeLessThanOrEqual(
                    FAMILY.danger!.range + 1,
                  );
                  expect(danger.c, at).toBeGreaterThan(0.17);
                  expect(ratio(danger, role(result, name, 'ground')), at).toBeGreaterThanOrEqual(3);
                  const warning = role(result, name, 'warning');
                  expect(hueDistance(warning.h, FAMILY.warning!.center), at).toBeLessThanOrEqual(
                    FAMILY.warning!.range + 1,
                  );
                  expect(warning.l, at).toBeGreaterThan(0.78);
                  expect(warning.c, at).toBeGreaterThan(0.14);
                  expect(role(result, name, 'on-warning').l, at).toBeLessThan(0.5);
                }
            },
          );
        },
      );

      RuleScenario(
        'keeps-a-semantic-color-set-by-hand-and-reports-a-clash',
        ({ Given, When, Then }) => {
          const brand = '#0d9488';
          const set = '#14b8a6';
          let result: GenerateAnswer, grey: GenerateAnswer, shared: GenerateAnswer;
          Given('a teal brand color and a success color set by hand to a teal near it', () => {});
          When("the generate tool makes the system's colors", async () => {
            result = await colourRun(brand, { colors: { success: set } });
            grey = await colourRun(BRANDS.orange, { colors: { info: '#808080' } });
            shared = await colourRun(BRANDS.orange, {
              colors: { warning: '#facc15' },
              shareWarningAndDanger: true,
            });
          });
          Then(
            'success keeps the color that was set, the report names its clash with the brand, and info is placed clear of it',
            () => {
              expect(formatHex(role(result, 'color.json', 'success'))).toBe(set);
              const setHue = oklch(parse(set))?.h ?? 0;
              for (const name of PALETTES)
                expect(hueDistance(role(result, name, 'success').h, setHue), name).toBeLessThan(3);
              const notes = result.notes.join(' ');
              expect(notes).toMatch(/success was set by hand.*the brand/);
              expect(notes).not.toMatch(/success moved/);
              // Info's family reaches down to cyan, toward the teal; it keeps clear of the set success.
              const info = role(result, 'color.json', 'info');
              expect(hueDistance(info.h, setHue)).toBeGreaterThan(30);
              // A grey set by hand has no hue to clash with or to push another color away.
              expect(grey.notes.join(' ')).not.toMatch(/info|hue 0\b/);
              // Shared, warning takes danger's color, so the set warning is not reported as kept.
              expect(shared.notes.join(' ')).not.toMatch(/warning was set by hand.*kept/);
              expect(shared.notes.join(' ')).toMatch(/warning set by hand gives way to danger/);
            },
          );
        },
      );

      RuleScenario('tints-the-neutrals-toward-a-chosen-direction', ({ Given, When, Then }) => {
        let result: GenerateAnswer;
        const warm = { hue: 60, chroma: 0.012 };
        Given(
          'an orange brand color, the scheme "dark-with-accent" and a warm neutral direction',
          () => {},
        );
        When("the generate tool makes the system's colors", async () => {
          result = await gen({
            generator: 'colour',
            input: { brand: '#ff7a1a', scheme: 'dark-with-accent', neutral: warm },
          });
        });
        Then(
          'the grounds, surfaces and ink carry the warm hue at a small chroma instead of pure gray',
          () => {
            for (const name of PALETTES)
              for (const key of [...GROUNDS, 'ink', 'ink-muted', 'border']) {
                const value = role(result, name, key);
                expect(value.c, `${name} ${key}`).toBeGreaterThan(0.005);
                expect(value.c, `${name} ${key}`).toBeLessThanOrEqual(warm.chroma + 0.001);
                expect(hueDistance(value.h, warm.hue), `${name} ${key}`).toBeLessThan(3);
              }
          },
        );
      });

      RuleScenario('lets-warning-and-danger-share-a-color-when-asked', ({ Given, When, Then }) => {
        Given('a request that warning and danger share one color', () => {});
        When("the generate tool makes the system's colors", async () => {
          // A yellow brand would move warning; shared, warning's own move is not reported.
          answers.set('shared', await colourRun('#f2c21b', { shareWarningAndDanger: true }));
        });
        Then('warning and danger have the same value and the report says they share it', () => {
          const result = answers.get('shared')!;
          for (const name of PALETTES) {
            expect(palette(result, name).warning).toEqual(palette(result, name).danger);
            expect(palette(result, name)['on-warning']).toEqual(palette(result, name)['on-danger']);
          }
          expect(result.notes.join(' ')).toMatch(/warning and danger share/);
          expect(result.notes.join(' ')).not.toMatch(/warning moved/);
        });
      });

      RuleScenario(
        'keeps-a-semantic-color-on-convention-when-the-brand-is-far-from-it',
        ({ Given, When, Then }) => {
          const brand = BRANDS.blue;
          const brandHue = oklch(parse(brand))?.h ?? 0;
          Given('a blue brand color far from every semantic hue except info', () => {});
          let grey: GenerateAnswer;
          When("the generate tool makes the system's colors", async () => {
            answers.set(brand, await colourRun(brand));
            grey = await colourRun('#7a6e6c');
          });
          Then(
            'success, warning and danger stay at their conventional hues, and info moves away from the brand',
            () => {
              const result = answers.get(brand)!;
              for (const name of PALETTES) {
                // Mapping into sRGB can turn a hue by a few degrees; a move to a family's edge is 12 or more.
                for (const meaning of ['success', 'warning', 'danger'])
                  expect(
                    hueDistance(role(result, name, meaning).h, FAMILY[meaning]!.center),
                    `${name} ${meaning}`,
                  ).toBeLessThan(3);
                const info = role(result, name, 'info');
                expect(hueDistance(info.h, brandHue)).toBeGreaterThan(
                  hueDistance(FAMILY.info!.center, brandHue),
                );
                expect(hueDistance(info.h, FAMILY.info!.center)).toBeLessThanOrEqual(
                  FAMILY.info!.range + 1,
                );
              }
              expect(result.notes.join(' ')).toMatch(/info moved/);
              expect(result.notes.join(' ')).not.toMatch(/(success|warning|danger) moved/);
              // A near-grey brand has no hue to be mistaken for, so it moves nothing.
              expect(grey.notes.join(' ')).not.toMatch(/moved from hue/);
            },
          );
        },
      );
    });
  },
  { excludeTags: ['acceptance'] },
);
