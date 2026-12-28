// "Today's output" is ramp-vivid-before.json, saved from the tool before the change, when vivid was the only behavior.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describeFeature, loadFeature } from '@amiceli/vitest-cucumber';
import { converter, differenceEuclidean, formatHex, parse } from 'culori';
import { expect, it } from 'vitest';
import { rampTool } from '../../src';

const REPO = path.resolve(import.meta.dirname, '../../../..');
const feature = await loadFeature(path.join(REPO, 'specs/features/generate-a-ramp.feature'));
const STYLES = rampTool.input.shape.style.unwrap().options;
const before = JSON.parse(
  readFileSync(path.join(import.meta.dirname, '../fixtures/ramp-vivid-before.json'), 'utf8'),
) as { input: object; output: any }[];

const ramp = (input: object) => rampTool.run(rampTool.input.parse(input)) as any;
const anchorShade = (out: any) => out.stops.find((s: any) => s.stop === out.anchor.stop);
const oklabDistance = differenceEuclidean('oklab');
const deltaE = (a: string, b: string) => 100 * oklabDistance(a, b);
const toOklch = converter('oklch');
const toRgb = converter('rgb');
const chroma = (hex: string) => toOklch(hex)?.c ?? 0;
const hue = (hex: string) => toOklch(hex)?.h ?? 0;
/** Degrees from one hue to another the shorter way round, 0 to 180. */
const hueGap = (a: number, b: number) => Math.abs(((((b - a) % 360) + 540) % 360) - 180);

/** Deterministic pseudo-random numbers in [0, 1), so a failing seed reproduces. */
function seeded(seed: number) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}
const oklchString = (o: { l: number; c: number; h: number }) => `oklch(${o.l} ${o.c} ${o.h})`;
/** A shade as the oklch export writes it: rounded to 4, 4 and 2 places. */
const fmt = (o: { l: number; c: number; h: number }) =>
  `${+o.l.toFixed(4)} ${+o.c.toFixed(4)} ${+o.h.toFixed(2)}`;
// The engine's own rounding tolerance for "inside sRGB": a quarter of an 8-bit step per channel.
const TOLERANCE = 1e-3;
const inSrgb = (c: any) => {
  const { r, g, b } = toRgb(c)!;
  return [r, g, b].every((v) => v >= -TOLERANCE && v <= 1 + TOLERANCE);
};
/** The shade's own oklch is a color sRGB shows, and it converts to the hex the result reports. */
function expectShadeShowable(s: { stop: number; oklch: any; hex: string }) {
  const color = parse(oklchString(s.oklch))!;
  expect(inSrgb(color), `stop ${s.stop} oklch ${oklchString(s.oklch)}`).toBe(true);
  expect(formatHex(color), `stop ${s.stop}`).toBe(s.hex);
}

const WARM = 55;
const COOL = 250;

describeFeature(feature, ({ Scenario }) => {
  Scenario('keeps-the-brand-color-in-its-ramp', ({ Given, When, Then }) => {
    const brand = '#3048c9';
    let ramps: any[] = [];
    Given('a brand color such as #3048c9, in each style', () => {});
    When('a ramp is generated with the default saturation', () => {
      ramps = STYLES.map((style: string) => ramp({ color: brand, style }));
    });
    Then('the anchor shade matches the brand color within 1 ΔE', () => {
      for (const out of ramps) {
        expect(deltaE(anchorShade(out).hex, brand)).toBeLessThan(1);
        expect(out.saturationMode).toBe('match');
      }
    });
  });

  Scenario('keeps-a-grey-seed-grey', ({ Given, When, Then }) => {
    const grey = '#6b7385';
    let ramps: any[] = [];
    Given('a grey such as #6b7385', () => {});
    When('a ramp is generated with the default saturation', () => {
      ramps = STYLES.map((style: string) => ramp({ color: grey, style }));
    });
    Then('no shade is more saturated than the grey itself by more than a rounding error', () => {
      // The shade's own OKLCH, not its hex: near black the nearest 8-bit hex (#000004) carries more chroma than
      // the shade asked for, which says nothing about the ramp.
      for (const out of ramps)
        for (const s of out.stops) expect(s.oklch.c).toBeLessThanOrEqual(chroma(grey) + 1e-6);
    });
  });

  Scenario('pushes-to-full-saturation-only-when-asked', ({ Given, When, Then }) => {
    const brand = '#3048c9';
    let cobalt: any;
    Given('the brand color #3048c9', () => {});
    When('a ramp is generated with saturation set to vivid', () => {
      cobalt = ramp({ color: brand, saturation: 'vivid' });
    });
    Then(
      "the shades match today's output, and the result reports the anchor's distance from the input",
      () => {
        for (const { input, output } of before) {
          const now = ramp({ ...input, saturation: 'vivid' });
          expect(now.anchor).toEqual(output.anchor);
          expect(now.exports).toEqual(output.exports);
          expect(now.stops).toMatchObject(output.stops);
        }
        expect(cobalt.saturationMode).toBe('vivid');
        expect(cobalt.anchorDistance).toBeCloseTo(deltaE(anchorShade(cobalt).hex, brand), 1);
        expect(cobalt.anchorDistance).toBeGreaterThan(1);
      },
    );
  });

  Scenario('leans-the-light-end-warm-and-the-dark-end-cool', ({ Given, When, Then }) => {
    const seed = '#6b7385';
    let plain: any;
    let leaning: any;
    Given('a neutral seed and ends set to light warm and dark cool', () => {});
    When('a ramp is generated', () => {
      plain = ramp({ color: seed });
      leaning = ramp({ color: seed, ends: { light: 'warm', dark: 'cool', amount: 'clear' } });
    });
    Then(
      "the lightest shade's hue sits toward warm, the darkest toward cool, and the anchor shade is unchanged",
      () => {
        const [light, dark] = [leaning.stops[0], leaning.stops.at(-1)];
        const [plainLight, plainDark] = [plain.stops[0], plain.stops.at(-1)];
        expect(hueGap(light.oklch.h, WARM)).toBeLessThan(hueGap(plainLight.oklch.h, WARM));
        expect(hueGap(dark.oklch.h, COOL)).toBeLessThan(hueGap(plainDark.oklch.h, COOL));
        expect(light.oklch.c).toBeLessThanOrEqual(chroma(seed) + 1e-6);
        expect(anchorShade(leaning).hex).toBe(anchorShade(plain).hex);
      },
    );
  });
  Scenario('lands-a-very-dark-color-on-the-darkest-step', ({ Given, When, Then }) => {
    const [dark, light] = ['#000033', '#fdf8f0'];
    let darkRamp: any;
    let lightRamp: any;
    Given(
      'a very dark color such as #000033, or a very light one such as #fdf8f0, in the default style',
      () => {},
    );
    When('a ramp is generated with the default saturation', () => {
      darkRamp = ramp({ color: dark });
      lightRamp = ramp({ color: light });
    });
    Then(
      'it is the 950 shade (or the 50 shade), the other shades step evenly lighter (or darker) from it, and no shade is darker than the dark color (or lighter than the light one)',
      () => {
        const lightness = (out: any) => out.stops.map((s: any) => s.oklch.l);
        expect(darkRamp.anchor.stop).toBe(950);
        expect(lightness(darkRamp).at(-1)).toBeCloseTo(toOklch(dark)!.l, 6);
        expect(lightRamp.anchor.stop).toBe(50);
        expect(lightness(lightRamp)[0]).toBeCloseTo(toOklch(light)!.l, 6);
        // Strictly lighter to darker in every style, so the ends never cross their neighbors.
        for (const style of STYLES)
          for (const color of [dark, light]) {
            const ls = lightness(ramp({ color, style }));
            for (let i = 1; i < ls.length; i++) expect(ls[i]).toBeLessThan(ls[i - 1]);
          }
      },
    );
  });

  Scenario('gives-each-shade-a-color-the-screen-can-show', ({ Given, When, Then }) => {
    let ramps: any[] = [];
    Given('the brand color #2563eb', () => {});
    When('a ramp is generated with the default saturation', () => {
      ramps = [11, 19].map((stops) => ramp({ color: '#2563eb', stops }));
    });
    Then(
      "every shade's oklch is inside sRGB, and converts to the same hex the result reports",
      () => {
        for (const out of ramps) for (const s of out.stops) expectShadeShowable(s);
      },
    );
  });

  // The property behind the example: random brand colors, every style, both stop counts.
  it('gives every shade of a random brand color a showable oklch that matches its hex', () => {
    const random = seeded(7);
    for (let n = 0; n < 40; n++) {
      const color = `oklch(${0.15 + random() * 0.8} ${random() * 0.37} ${random() * 360})`;
      const stops = random() < 0.5 ? 11 : 19;
      for (const style of STYLES)
        for (const s of ramp({ color, style, stops }).stops) expectShadeShowable(s);
    }
  });

  Scenario('writes-the-same-color-in-every-format', ({ Given, When, Then }) => {
    let out: any;
    let hexCss = '';
    Given('a ramp for #2563eb', () => {});
    When('it is formatted as oklch, hex and css variables', () => {
      const format = (space: string) => ({ format: 'css-variables', space, name: 'brand' });
      out = ramp({ color: '#2563eb', format: format('oklch') });
      hexCss = ramp({ color: '#2563eb', format: format('hex') }).exports[0].content;
    });
    Then('each shade names the same color in every format, within rounding', () => {
      const values = (css: string) => [...css.matchAll(/--ref-color-brand-(\d+): (.+);/g)];
      const inOklch = values(out.exports[0].content);
      const inHex = values(hexCss);
      expect(inOklch).toHaveLength(11);
      inOklch.forEach((m, i) => {
        expect(m[1]).toBe(inHex[i][1]);
        expect(m[2]).toBe(`oklch(${fmt(out.stops[i].oklch)})`);
        expect(inHex[i][2]).toBe(out.stops[i].hex);
        expect(deltaE(m[2], inHex[i][2])).toBeLessThan(0.5);
      });
    });
  });

  Scenario('keeps-the-anchor-exact-after-the-gamut-cap', ({ Given, When, Then }) => {
    const brands = ['#3048c9', '#6b7385', '#eee7db'];
    let ramps: { brand: string; out: any }[] = [];
    Given('brand colors such as #3048c9, #6b7385 and #eee7db, in every style', () => {});
    When('a ramp is generated', () => {
      ramps = brands.flatMap((brand) =>
        STYLES.map((style: string) => ({ brand, out: ramp({ color: brand, style }) })),
      );
    });
    Then('the anchor shade still matches the input within 1 ΔE', () => {
      for (const { brand, out } of ramps) {
        expect(deltaE(anchorShade(out).hex, brand)).toBeLessThan(1);
        expect(deltaE(oklchString(anchorShade(out).oklch), brand)).toBeLessThan(1);
      }
    });
  });

  Scenario('says-when-the-brand-color-itself-is-outside-the-screen', ({ Given, When, Then }) => {
    const color = 'oklch(0.6 0.35 260)';
    let out: any;
    let inside: any;
    Given('the color oklch(0.6 0.35 260)', () => {});
    When('a ramp is generated', () => {
      out = ramp({ color });
      inside = ramp({ color: '#2563eb' });
    });
    Then('the result says the input is outside sRGB and how far its shown hex is from it', () => {
      expect(out.outsideSrgb.note).toMatch(/outside sRGB/);
      expect(out.outsideSrgb.anchorDistance).toBeCloseTo(deltaE(anchorShade(out).hex, color), 1);
      expect(out.outsideSrgb.anchorDistance).toBeGreaterThan(1);
      expect(inside.outsideSrgb).toBeUndefined();
    });
  });

  Scenario('writes-tailwind-v4-names-the-utilities-use', ({ Given, When, Then }) => {
    let out: any;
    Given('a ramp named brand', () => {});
    When('it is formatted for Tailwind v4', () => {
      const format = { format: 'tailwind-v4', space: 'hex', name: 'brand', prefix: 'acme' };
      out = ramp({ color: '#0e8f8f', format });
    });
    Then(
      'the theme defines --color-brand-50 to --color-brand-950, so bg-brand-50 works',
      async () => {
        const css: string = out.exports[0].content;
        const names = [...css.matchAll(/^ {2}(--[\w-]+):/gm)].map((m) => m[1]);
        expect(names).toEqual(out.stops.map((s: any) => `--color-brand-${s.stop}`));
        // Tailwind itself makes the utilities from the theme, with nothing else in the stylesheet.
        const { compile } = await import('tailwindcss');
        const tailwind = await compile(`${css}\n@tailwind utilities;`);
        const built = tailwind.build(out.stops.map((s: any) => `bg-brand-${s.stop}`));
        for (const s of out.stops) {
          expect(built).toContain(`background-color: var(--color-brand-${s.stop})`);
          expect(built).toContain(`--color-brand-${s.stop}: ${s.hex};`);
        }
      },
    );
  });
});
