import { formatHex, formatRgb, parse, wcagContrast } from 'culori';
import { resolveTokenValue, type SwashJson, type Token } from '@swash/design';
import { tokenName, tokenValue } from '@swash/system';
import { projectSurface } from './surfaces';

/** One text colour on one ground, with the contrast between them. */
export type Reading = { ground: string; groundVariable: string; ratio: number };

/** A colour of the kit as the guidelines show it: once, with its role, values and where its text reads. */
export type Colour = {
  path: string;
  /** The last word of the path, which names the colour. */
  name: string;
  role: string;
  hex: string;
  rgb: string;
  /** The CSS variable and the value as written, for the collapsed detail. */
  variable: string;
  raw: string;
  /** The `on-` partner that is text on this colour, with its contrast. */
  textOnIt?: { name: string; variable: string; ratio: number };
  /** This colour as text on the ground and on the surface, each with its contrast. */
  asText: Reading[];
  /** What the colour's name is written in on its swatch, as a CSS colour. */
  ink: string;
};

/**
 * The lower of the contrast as written and in the 8 bits a screen shows, so no pair offered as text renders just
 * under the floor.
 */
const ratioOf = (a: string, b: string): number =>
  Math.min(wcagContrast(a, b), wcagContrast(formatHex(a) ?? a, formatHex(b) ?? b));

/**
 * The colours of one theme, each once. An `on-` colour is folded into the colour it is text on, so a colour that
 * is only a partner is not shown twice. `asText` is measured against the ground and the surface only, the two
 * grounds a page sets text on.
 */
export function colours(tokens: readonly Token[], settings: SwashJson, floor: number): Colour[] {
  const all = tokens.filter((t) => t.type === 'color');
  const find = (path: string) => all.find((t) => t.path === path);
  const css = (t: Token) => tokenValue('color', resolveTokenValue(t, [...tokens]), settings) ?? '';
  const hexOf = (t: Token) => {
    const c = parse(css(t));
    return c ? formatHex(c) : css(t);
  };
  const ground = ['color.ground', 'color.background', 'color.bg'].map(find).find(Boolean);
  const surface = projectSurface(all);
  const ink = ['color.ink', 'color.foreground', 'color.text'].map(find).find(Boolean);
  const grounds = [ground, surface].filter((t): t is Token => Boolean(t));
  const isPartner = (t: Token) => /^on-/.test(t.path.split('.').at(-1) ?? '');
  return all
    .filter((t) => !isPartner(t))
    .map((t) => {
      const partner = find(t.path.replace(/\.([^.]+)$/, '.on-$1'));
      const rgb = parse(css(t));
      const candidates = [partner, ink, ground].filter((c): c is Token => Boolean(c) && c !== t);
      const best = candidates.sort((a, b) => ratioOf(css(b), css(t)) - ratioOf(css(a), css(t)))[0];
      // A mid tone, such as a control edge, can leave every project colour short of the floor on its swatch.
      const plain = ratioOf('black', css(t)) >= ratioOf('white', css(t)) ? 'black' : 'white';
      const readable = best && ratioOf(css(best), css(t)) >= floor;
      return {
        path: t.path,
        name: t.path.split('.').at(-1) ?? t.path,
        role: t.description ?? '',
        hex: hexOf(t),
        rgb: rgb ? formatRgb(rgb) : '',
        variable: tokenName(t.path, settings),
        raw: css(t),
        ...(partner
          ? {
              textOnIt: {
                name: partner.path.split('.').at(-1) ?? '',
                variable: tokenName(partner.path, settings),
                ratio: ratioOf(css(partner), css(t)),
              },
            }
          : {}),
        asText: grounds.includes(t)
          ? []
          : grounds.map((g) => ({
              ground: g.path.split('.').at(-1) ?? g.path,
              groundVariable: tokenName(g.path, settings),
              ratio: ratioOf(css(t), css(g)),
            })),
        ink: readable ? `var(${tokenName(best.path, settings)})` : plain,
      };
    });
}
