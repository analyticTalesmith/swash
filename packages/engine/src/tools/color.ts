import { converter, differenceEuclidean, formatHex, parse, wcagContrast } from 'culori';
import { z } from 'zod';
import {
  ContrastCheckRequestSchema,
  FormatSpecSchema,
  ResolveRequestSchema,
} from '../../vendor/themeworks/mcp/src/schemas';
import {
  clampToGamut,
  classifyGamut,
} from '../../vendor/themeworks/src/lib/engine/ramp/clampToGamut';
import { formatRamp } from '../../vendor/themeworks/src/lib/engine/ramp/formatRamp';
import type { RampStopResult } from '../../vendor/themeworks/src/lib/engine/ramp/types';
import { makeOklch } from '../../vendor/themeworks/src/lib/engine/colorScience';
import { resolveColorName } from '../../vendor/themeworks/src/lib/engine/colorNameResolver';
import { computeAnchorStop } from '../../vendor/themeworks/src/lib/engine/ramp/computeAnchorStop';
import {
  DEFAULT_STYLE,
  STYLE_SPECS,
  styleToCurves,
  type StyleName,
} from '../../vendor/themeworks/src/lib/engine/ramp/presets';
import {
  checkContrast,
  generateRampTool,
  resolveColor,
} from '../../vendor/themeworks/mcp/src/utilityTools';
import { defineTool } from '@swash/registry';

const toRgb = converter('rgb');

/**
 * What the screen shows for a translucent color over an opaque one: each sRGB channel mixed by alpha, as browsers
 * composite, and rounded to the 8-bit step the screen has. The engine measures flat hex colors only and would
 * otherwise read `rgba(0,0,0,0.5)` on white as black.
 */
function blendOver(fg: string, bg: string): string {
  const [top, under] = [toRgb(parse(fg.trim())!), toRgb(parse(bg.trim())!)];
  const alpha = top.alpha ?? 1;
  // Whole 8-bit steps first, so a channel that lands on a half step rounds the way the CSS number says.
  const mix = (f: number, b: number) =>
    Math.round(alpha * Math.round(f * 255) + (1 - alpha) * Math.round(b * 255)) / 255;
  return formatHex({
    mode: 'rgb',
    r: mix(top.r, under.r),
    g: mix(top.g, under.g),
    b: mix(top.b, under.b),
  });
}

export const contrastTool = defineTool({
  id: 'contrast',
  title: 'Check contrast',
  kind: 'verifier',
  runs: 'anywhere',
  example: { fg: '#6b7280', bg: '#ffffff', fix: 'fg' },
  description:
    'Check a foreground and background colour against WCAG 2 and APCA. Returns the ratio, which levels pass, whether the target is reachable on this background, and optionally the nearest passing foreground. Treat the result as fact: if it fails, use the suggested colour or pick another pair.',
  input: ContrastCheckRequestSchema.extend({
    v: z.literal(1).default(1),
    fg: z
      .string()
      .min(1)
      .max(200)
      .refine((s) => parse(s.trim()) !== undefined, 'Not a CSS colour.'),
    bg: z
      .string()
      .min(1)
      .max(200)
      .refine((s) => parse(s.trim()) !== undefined, 'Not a CSS colour.')
      .refine(
        (s) => (parse(s.trim())?.alpha ?? 1) === 1,
        "A translucent background can't be judged: pass the opaque color underneath it.",
      ),
  }),
  run: (input) => {
    const translucent = (parse(input.fg.trim())?.alpha ?? 1) < 1;
    // Changing the background changes what the translucent text blends to, so no ratio for a fixed one is true.
    if (translucent && input.fix === 'bg')
      return {
        ok: false,
        message:
          "Can't fix the background of translucent text: pass the opaque text color, or fix the text.",
      };
    const fg = translucent ? blendOver(input.fg, input.bg) : input.fg;
    const result = checkContrast({ ...input, fg }) as { fix?: { fixedValue: string } };
    if (result.fix) {
      // The engine's fix says which color it chose, not what that buys; say the ratio and levels it reaches.
      const ratio =
        input.fix === 'bg'
          ? wcagContrast(fg, result.fix.fixedValue)
          : wcagContrast(result.fix.fixedValue, input.bg);
      Object.assign(result.fix, {
        ratio,
        passes: { '3': ratio >= 3, '4.5': ratio >= 4.5, '7': ratio >= 7 },
      });
    }
    // Say what was measured when it isn't the color the caller wrote.
    return translucent ? { measuredFg: fg, ...result } : result;
  },
});

export const resolveColorTool = defineTool({
  id: 'resolve-color',
  title: 'Resolve a colour',
  kind: 'verifier',
  runs: 'anywhere',
  example: { input: 'dusty rose' },
  description:
    'Turn any colour input (a name such as "dusty rose", hex, oklch(), rgb() or hsl()) into an exact OKLCH value with hex, RGB, HSL and P3 forms, its gamut, its natural ramp stop and the closest named colour.',
  input: ResolveRequestSchema,
  run: (input) => resolveColor(input.input),
});

const toOklch = converter('oklch');
const toP3 = converter('p3');
const STYLES = Object.keys(STYLE_SPECS) as [StyleName, ...StyleName[]];
const STOPS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950] as const;

/** A CSS colour, or failing that a colour name ("dusty rose"), as OKLCH. */
export function colourToOklch(input: string): { l: number; c: number; h: number } | null {
  const parsed = parse(input.trim());
  if (parsed) {
    const o = toOklch(parsed);
    return { l: o.l ?? 0, c: o.c ?? 0, h: Number.isFinite(o.h) ? (o.h as number) : 0 };
  }
  return resolveColorName(input)?.oklch ?? null;
}

const oklabDistance = differenceEuclidean('oklab');

/**
 * `match` keeps the input's own chroma (the engine's input-multiplier mode); `vivid` is each shade at the most
 * chroma sRGB allows (gamut-target), the only behavior before ramps kept the brand color.
 */
const SATURATION_MODES = { match: 'input-multiplier', vivid: 'gamut-target' } as const;

/**
 * Where the ends lean: OKLCH hue 55 is orange, 250 is blue. Each end turns toward its target the shorter way
 * round, by at most these degrees and never past it; `clear` is about the Lush style's own 15 degree turn at its
 * dark end, so the ramp still reads as one color. Warm sits at 55 rather than a yellower 70 because the shorter
 * way flips at the target's opposite hue: at 70 that is 250, and a slate or ink blue (hue 245-250) asked to warm
 * would turn toward cyan instead of toward violet and red. At 55 the flip is at 235, below most brand blues.
 */
const END_HUES = { warm: 55, cool: 250 } as const;
const END_DEGREES = { subtle: 8, clear: 16 } as const;

type Oklch = { l: number; c: number; h: number };
type Ends = { light?: 'warm' | 'cool'; dark?: 'warm' | 'cool'; amount: 'subtle' | 'clear' };

/**
 * The stop whose lightness on the style's own curve is nearest the input's. A color beyond the curve's end lands
 * on that end (a very dark one on 950), and a tie goes to the darker stop. The engine fills the other stops from
 * the curve around it, so nothing is moved past black or white to make room.
 */
function nearestStop(lightness: number, curveL: readonly number[]): (typeof STOPS)[number] {
  let nearest = 0;
  curveL.forEach((l, i) => {
    if (Math.abs(l - lightness) <= Math.abs(curveL[nearest] - lightness)) nearest = i;
  });
  return STOPS[nearest];
}

/** The signed turn from one hue toward another, the shorter way round, at most `limit` degrees. */
function turnToward(from: number, to: number, limit: number): number {
  const gap = ((((to - from) % 360) + 540) % 360) - 180;
  return Math.sign(gap) * Math.min(Math.abs(gap), limit);
}

/**
 * The hue offset each canonical stop adds for the ends: nothing at the anchor, growing in a straight line to the
 * full turn at stop 50 (light) and 950 (dark).
 */
function endOffsets(hue: number, anchorIndex: number, ends: Ends): number[] {
  const last = STOPS.length - 1;
  const degrees = END_DEGREES[ends.amount];
  const light = ends.light ? turnToward(hue, END_HUES[ends.light], degrees) : 0;
  const dark = ends.dark ? turnToward(hue, END_HUES[ends.dark], degrees) : 0;
  return STOPS.map((_, i) => {
    if (i < anchorIndex) return (light * (anchorIndex - i)) / anchorIndex;
    if (i > anchorIndex) return (dark * (i - anchorIndex)) / (last - anchorIndex);
    return 0;
  });
}

/**
 * The style's curves, shaped for the saturation mode and the ends. In `match` the engine sets the anchor's
 * lightness itself but takes its chroma and hue from the S and H curves at that stop, so both are made relative
 * to the anchor: S divided by its value there, H less its offset there. S is also capped at 1, so no shade is more
 * saturated than the input: a grey stays grey even when the anchor sits where the style tapers (a pale seed on
 * stop 50 in Photographic would otherwise get nearly three times its chroma in the mid stops). `vivid` keeps the
 * style's curves as they are.
 */
function rampCurves(
  style: StyleName,
  saturation: keyof typeof SATURATION_MODES,
  oklch: Oklch,
  anchorIndex: number,
  ends: Ends | undefined,
) {
  const c = styleToCurves(style);
  let H = [...c.H];
  let S = [...c.S];
  if (saturation === 'match') {
    const [h0, s0] = [c.H[anchorIndex], c.S[anchorIndex]];
    H = H.map((h) => h - h0);
    S = S.map((s) => Math.min(s / s0, 1));
  }
  if (ends) {
    const lean = endOffsets(oklch.h, anchorIndex, ends);
    H = H.map((h, i) => h + lean[i]);
  }
  return { L: [...c.L], H, S };
}

/**
 * `input-multiplier` asks for the input's chroma at every lightness, and the engine clamps only the hex, so
 * shades lighter or darker than the input report an oklch no screen shows. This gives the shade the oklch its hex
 * shows (the same lightness and hue at the largest chroma sRGB holds) and redoes the P3 value and gamut from it,
 * so the oklch, hex, rgb, hsl and p3 formats all name one color; the hex, rgb and hsl already are that color. A
 * shade the engine finds inside sRGB, within its own rounding tolerance, is left exactly as it is, so a brand
 * color near the edge, such as #000033, stays the anchor.
 */
function inSrgb(stop: RampStopResult): RampStopResult {
  const { value: oklch, clamped } = clampToGamut(stop.oklch, 'rgb');
  if (!clamped) return stop;
  const p3 = toP3(makeOklch(oklch.l, oklch.c, oklch.h));
  return {
    ...stop,
    oklch,
    p3: { r: p3.r, g: p3.g, b: p3.b },
    gamut: classifyGamut(oklch),
    clampedToSrgb: false,
    clampedToP3: false,
  };
}

/**
 * The ramp as code. The engine names every shade `--ref-color-<name>-<stop>`, which suits plain CSS but not Tailwind
 * v4: it makes utilities only from its own `--color-*` names, so the prefix is dropped there too.
 */
function rampCode(stops: RampStopResult[], spec: z.output<typeof FormatSpecSchema>): string {
  if (spec.format !== 'tailwind-v4') return formatRamp(stops, spec);
  return formatRamp(stops, { ...spec, prefix: '' }).replace(/^ {2}--ref-color-/gm, '  --color-');
}

export const RampInput = z.strictObject({
  color: z
    .string()
    .min(1)
    .max(200)
    .describe('The brand colour: hex, oklch(), rgb(), hsl() or a name such as "dusty rose".'),
  style: z.enum(STYLES).default(DEFAULT_STYLE),
  saturation: z
    .enum(['match', 'vivid'])
    .default('match')
    .describe(
      '"match" keeps the input\'s saturation in every shade, so the anchor shade is the input colour and a grey gives a grey ramp. "vivid" pushes each shade to the most saturated the screen can show.',
    ),
  ends: z
    .strictObject({
      light: z.enum(['warm', 'cool']).optional(),
      dark: z.enum(['warm', 'cool']).optional(),
      amount: z.enum(['subtle', 'clear']).default('subtle'),
    })
    .optional()
    .describe(
      'Turn the hue of the light and dark ends toward warm (orange) or cool (blue), from nothing at the anchor to the full amount at the end shade.',
    ),
  stops: z.union([z.literal(11), z.literal(19)]).default(11),
  format: FormatSpecSchema.extend({
    prefix: FormatSpecSchema.shape.prefix.describe(
      'A prefix for the names in css-variables. The Tailwind formats take none: Tailwind only makes utilities from its own names.',
    ),
  })
    .optional()
    .describe('Also return the ramp as code.'),
});

export const rampTool = defineTool({
  id: 'ramp',
  title: 'Generate a colour ramp',
  kind: 'generator',
  runs: 'anywhere',
  example: { color: '#2563eb', format: { format: 'tailwind-v4', space: 'oklch', name: 'brand' } },
  description:
    'Generate an even colour ramp (11 or 19 stops, 50 to 950) from one brand colour, optionally formatted as Tailwind v4 or v3, CSS variables or JSON. By default the ramp keeps the colour\'s own saturation, so the anchor shade is the colour you gave; "vivid" pushes every shade to full saturation and reports how far the anchor moved. The light and dark ends can lean warm or cool. Use it instead of picking shades by eye.',
  input: RampInput,
  run: (input) => {
    const oklch = colourToOklch(input.color);
    if (!oklch) return { ok: false, message: `Could not read "${input.color}" as a colour.` };
    // `vivid` keeps the engine's own pick (1000 x (1 - L)); `match` picks by the style's own lightness curve.
    const anchorStop =
      input.saturation === 'match'
        ? nearestStop(oklch.l, styleToCurves(input.style).L)
        : computeAnchorStop(oklch);
    const ramp = generateRampTool({
      oklch,
      anchorStop: (input.saturation === 'match' ? anchorStop : 'auto') as 'auto',
      curve: rampCurves(
        input.style,
        input.saturation,
        oklch,
        STOPS.indexOf(anchorStop as (typeof STOPS)[number]),
        input.ends,
      ),
      stopList: input.stops,
      saturationMode: SATURATION_MODES[input.saturation],
      outputs: { colors: true },
    }) as { stops: RampStopResult[]; anchor: object };
    // The exports are made here, from the stops as returned, so every format names the same shade.
    const withExports = (stops: RampStopResult[]) => ({
      stops,
      ...(input.format && {
        exports: [
          {
            format: input.format.format,
            space: input.format.space,
            content: rampCode(stops, input.format),
          },
        ],
      }),
    });
    const anchor = ramp.stops.find((s) => s.stop === anchorStop)!;
    const distance =
      Math.round(100 * oklabDistance({ mode: 'oklch', ...oklch }, anchor.hex) * 100) / 100;
    if (input.saturation === 'match') {
      const shown = ramp.stops.map(inSrgb);
      return {
        saturationMode: 'match',
        // The engine was handed a number; the caller never chooses one, so the anchor is reported as auto.
        anchor: { ...ramp.anchor, mode: 'auto' },
        ...(clampToGamut(oklch, 'rgb').clamped && {
          outsideSrgb: {
            note: `This color is outside sRGB, so no standard screen shows it: the anchor shade is the nearest color that does, ${distance} ΔE away.`,
            anchorDistance: distance,
          },
        }),
        ...withExports(shown),
      };
    }
    return {
      saturationMode: 'vivid',
      anchorDistance: distance,
      anchor: ramp.anchor,
      ...withExports(ramp.stops),
    };
  },
});
