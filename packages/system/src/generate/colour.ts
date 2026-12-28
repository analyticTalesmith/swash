// From ../prism src/logic/generators/colour.ts at e84c223. The semantic colors' hues and their collision rule
// come from ThemeWorks (./semantic.ts).
import { DesignError } from '@swash/design';
import { oklch, rgb, type Oklch, type Rgb } from 'culori';
import type { z } from 'zod';
import { findLightness, mapped, screenContrast } from './colourMath';
import type { ColourInput, GenerateAnswer } from './schemas';
import { semanticHues, type Meaning } from './semantic';
import { TABLES } from './tables';

/**
 * Light and dark palettes with every role, built from a brand colour and a scheme, so each text pair meets
 * `floor`, and each fill and the control edge stand out from their ground by `nonTextFloor`. The brand colour is kept exactly as the
 * light primary when it can be; any role moved to meet a floor is named in the notes. The four core semantic
 * colors keep clear of the brand and the accent, and any that moves is named in the notes too.
 */
export function colour(
  input: z.output<typeof ColourInput>,
  floor: number,
  nonTextFloor: number,
): GenerateAnswer {
  const brand = oklch(input.brand);
  if (!brand) throw new DesignError('brand: invalid colour');
  const hue = brand.h ?? 0;
  const notes: string[] = [],
    report: GenerateAnswer['report'] = [],
    files: GenerateAnswer['files'] = [];
  const varies = TABLES.varyingSchemes.includes(input.scheme);
  const side = varies && input.seed % TABLES.halves ? -1 : 1;
  const variation = ['analogous', 'polychrome'].includes(input.scheme)
    ? Math.floor(input.seed / TABLES.halves) % TABLES.variation
    : 0;
  const accentHue =
    (hue + side * (TABLES.offsets[input.scheme] + variation) + TABLES.circle) % TABLES.circle;
  // The person's own colors, written back exactly as they gave them wherever they are kept unchanged.
  const exact = new Map<Oklch, Rgb>([[brand, rgb(input.brand)!]]);
  const setColors: Partial<Record<Meaning, Oklch>> = {};
  const shared = input.semantic.shareWarningAndDanger;
  for (const [meaning, hex] of Object.entries(input.semantic.colors) as [Meaning, string][]) {
    // Sharing gives warning danger's color, so a warning set by hand is not placed or checked.
    if (shared && meaning === 'warning') {
      notes.push(
        'the warning set by hand gives way to danger, since warning and danger share one color',
      );
      continue;
    }
    const color = oklch(hex)!;
    setColors[meaning] = color;
    exact.set(color, rgb(hex)!);
  }
  const semantic = semanticHues(
    [
      { name: 'brand', hue, chroma: brand.c, pinned: true },
      { name: 'accent', hue: accentHue, chroma: brand.c, pinned: false },
    ],
    Object.fromEntries(
      Object.entries(setColors).map(([meaning, c]) => [meaning, { hue: c.h ?? 0, chroma: c.c }]),
    ),
  );
  notes.push(...semantic.clashes);
  const { warning: warningMove, ...otherMoves } = semantic.moves;
  // A shared warning takes danger's color, so where warning's own hue went no longer matters.
  if (warningMove && !shared) notes.push(warningMove);
  notes.push(...Object.values(otherMoves));
  if (shared) notes.push('warning and danger share one color, as asked: the danger color');
  for (const palette of ['light', 'dark'] as const) {
    const t = TABLES[palette],
      tint = input.neutral
        ? input.neutral.chroma
        : ['black-and-white', 'neutral-with-accent', 'dark-with-accent'].includes(input.scheme) ||
            brand.c < TABLES.achromatic
          ? 0
          : TABLES.tint;
    const make = (l: number, c = tint, h = input.neutral?.hue ?? hue): Oklch =>
      mapped({ mode: 'oklch', l, c, h });
    /** The color at this lightness and hue with most of the chroma a screen can show there. */
    const vivid = (l: number, h: number): Oklch =>
      make(l, mapped({ mode: 'oklch', l, c: 1, h }).c * TABLES.vividness, h);
    const shift = palette === 'light' && input.scheme === 'dark-with-accent' ? TABLES.darken : 0;
    const ground = make(t.ground - shift),
      surface = make(t.surface - shift),
      raised = make(t.raised - shift);
    const fit = (color: Oklch, atLeast = floor) => {
      const result = findLightness(color, [ground, surface, raised], atLeast);
      if (!result) throw new DesignError(`no lightness can meet ${atLeast} for ${palette} palette`);
      return result;
    };
    const textOn = (color: Oklch) => {
      const black = make(0, 0),
        white = make(1, 0);
      return screenContrast(black, color) >= screenContrast(white, color) ? black : white;
    };
    const usable = (color: Oklch, name: string, needsGround: boolean) => {
      const meets = (c: Oklch) =>
        screenContrast(textOn(c), c) >= floor &&
        (!needsGround || screenContrast(c, ground) >= nonTextFloor);
      if (meets(color)) return color;
      const candidates = [make(0, 0), make(1, 0)]
        .flatMap((bg) => {
          const text = findLightness(color, [bg], floor);
          const groundFit = needsGround ? findLightness(color, [ground], nonTextFloor) : color;
          return [
            text,
            groundFit,
            text && needsGround ? findLightness(text, [ground], nonTextFloor) : text,
          ];
        })
        .filter((v): v is Oklch => v !== undefined && meets(v))
        .sort((a, b) => Math.abs(a.l - color.l) - Math.abs(b.l - color.l));
      const chosen = candidates[0];
      if (!chosen) throw new DesignError(`no lightness can meet the floors for ${name}`);
      notes.push(
        `${palette} ${name} moved by ${Math.abs(chosen.l - color.l).toFixed(TABLES.decimals)} lightness to meet the floors`,
      );
      return chosen;
    };
    const primary = usable(brand, 'primary', palette === 'dark');
    if (palette === 'light' && screenContrast(primary, ground) < nonTextFloor)
      notes.push('light primary cannot stand out on ground; use a border or primary-text');
    const accent = usable(make(brand.l, brand.c, accentHue), 'accent', true);
    const meanings: Record<string, Oklch> = {};
    for (const meaning of Object.keys(semantic.hues) as Meaning[]) {
      const h = semantic.hues[meaning];
      // Warning's fill is a light yellow with dark text on it, so it is not asked to stand out from a light
      // ground; the other fills must, or a destructive button reads as disabled. A color the person set is kept
      // exactly in the light palette, as the brand is, and the notes say when it can't stand out.
      const set = setColors[meaning];
      const fill = usable(
        set ?? vivid(meaning === 'warning' ? t.warningFill : t.fill, h),
        meaning,
        meaning !== 'warning' && !(set && palette === 'light'),
      );
      if (set && meaning !== 'warning' && screenContrast(fill, ground) < nonTextFloor)
        notes.push(
          `${palette} ${meaning}, set by hand, cannot stand out on ground; give it a border`,
        );
      meanings[meaning] = fill;
      meanings[`on-${meaning}`] = textOn(fill);
      meanings[`${meaning}-text`] = fit(vivid(t.status, h));
    }
    if (shared) {
      meanings.warning = meanings.danger!;
      meanings['on-warning'] = meanings['on-danger']!;
      meanings['warning-text'] = meanings['danger-text']!;
    }
    const colors: Record<string, Oklch> = {
      ground,
      surface,
      'surface-raised': raised,
      ink: fit(make(t.ink)),
      'ink-muted': fit(make(t.muted)),
      border: make(t.border),
      // `border` divides and may stay light; the edge a person needs to find a control by may not.
      'border-control': fit(make(t.border), nonTextFloor),
      primary,
      'on-primary': textOn(primary),
      'primary-text': [ground, surface, raised].every((bg) => screenContrast(brand, bg) >= floor)
        ? brand
        : fit(brand),
      accent,
      'on-accent': textOn(accent),
      ...meanings,
    };
    const tokens: Record<string, unknown> = {};
    for (const [name, c] of Object.entries(colors)) {
      const kept = exact.get(c);
      const round = (n: number) => Math.round(n * TABLES.precision) / TABLES.precision;
      tokens[name] = {
        $type: 'color',
        $value: kept
          ? {
              colorSpace: 'srgb',
              components: [round(kept.r), round(kept.g), round(kept.b)],
            }
          : { colorSpace: 'oklch', components: [c.l, c.c, c.h ?? 0] },
      };
    }
    files.push({
      path: palette === input.theme ? 'color.json' : `themes/${palette}/color.json`,
      tokens: { color: tokens },
    });
    const pairs: [string, string][] = [];
    const semanticNames = Object.keys(semantic.hues);
    for (const fg of ['ink', 'ink-muted', 'primary-text', ...semanticNames.map((m) => `${m}-text`)])
      for (const bg of ['ground', 'surface', 'surface-raised']) pairs.push([fg, bg]);
    pairs.push(['on-primary', 'primary'], ['on-accent', 'accent']);
    for (const meaning of semanticNames) pairs.push([`on-${meaning}`, meaning]);
    pairs.sort((a, b) =>
      a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : a[1] < b[1] ? -1 : a[1] > b[1] ? 1 : 0,
    );
    for (const [foreground, background] of pairs)
      report.push({
        palette,
        foreground,
        background,
        ratio: screenContrast(colors[foreground] ?? ground, colors[background] ?? ground),
        floor,
      });
  }
  files.sort((a, b) => Number(a.path !== 'color.json') - Number(b.path !== 'color.json'));
  return { generator: 'colour', files, report, notes };
}
