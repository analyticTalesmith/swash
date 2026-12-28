// From ../prism src/logic/board/palette.ts at e84c223.
import { converter, formatHex, formatHex8, parse } from 'culori';
import { alias, compareText, resolveTokenValue, type SwashJson, type Token } from '@swash/design';
import { contrast, over } from '@swash/checks';
import { tokenName, tokenValue } from '@swash/system';
import { tier as tierOf } from '../tune/tune';
import { projectSurface, surfaceLevels, surfaceStack } from './surfaces';
const escape = (s: string) =>
  s
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
const rgb = converter('rgb');

const TEXT_ROLE =
  /^color\.(ink|ink-muted|foreground|muted|text|link|primary-text|(danger|warning|success|info)(-text)?)$/;
const EDGE_ROLE = /^color\.(border-control|control-border)$/;

/** The contrast a text pair and a control's edge must reach, from the project's rules. */
export type Floors = { text: number; edge: number };

/** Two colours a page puts together. `background` is absent when the project names no ground. */
type Pair = { foreground: Token; background: Token | undefined; edge: boolean };

export type CheckedPair = Pair & {
  ratio: number | undefined;
  floor: number;
  /** The CSS variables a page paints the pair with. */
  variables: { foreground: string; background: string | undefined };
};

const schemeOf = (theme: string): 'light' | 'dark' =>
  theme.toLowerCase().includes('dark') ? 'dark' : 'light';

const groundOf = (colours: Token[]) =>
  ['color.ground', 'color.background', 'color.bg']
    .map((path) => colours.find((t) => t.path === path))
    .find(Boolean);

/**
 * The pairs whose contrast is judged: each `on-` colour on its fill, each text role on the grounds text is set
 * on, and each control edge against the same grounds.
 */
function pairsOf(colours: Token[]): Pair[] {
  const find = (path: string) => colours.find((t) => t.path === path);
  const partner = (t: Token) => find(t.path.replace(/\.([^.]+)$/, '.on-$1'));
  const ground = groundOf(colours);
  const others = [projectSurface(colours), find('color.surface-raised')];
  const grounds = [ground, ...new Set(others.filter((t): t is Token => Boolean(t)))];
  const onGrounds = (foreground: Token, edge: boolean) =>
    grounds.map((background) => ({ foreground, background, edge }));
  return [
    ...colours.flatMap((t) => {
      const on = partner(t);
      return on ? [{ foreground: on, background: t, edge: false }] : [];
    }),
    ...colours
      .filter((t) => TEXT_ROLE.test(t.path) && !partner(t))
      .flatMap((t) => onGrounds(t, false)),
    ...colours.filter((t) => EDGE_ROLE.test(t.path)).flatMap((t) => onGrounds(t, true)),
  ];
}

function colourValue(t: Token, ts: Token[], settings: SwashJson): string {
  const own = ts.find((x) => x.path === t.path) ?? t;
  return tokenValue('color', resolveTokenValue(own, ts), settings) ?? '';
}

/** The contrast of one colour on another as a screen of this scheme shows them, or nothing for an unreadable one. */
function contrastOf(a: string, b: string, scheme: 'light' | 'dark'): number | undefined {
  // As written, and in the 8 bits a screen shows: the lower of the two is the one a person is told.
  const at = (round: (n: number) => number): number | undefined => {
    const convert = (v: string) => {
      const c = rgb(parse(v));
      const channel = (n: number) => round(Math.max(0, Math.min(1, n)) * 255);
      return c ? { r: channel(c.r), g: channel(c.g), b: channel(c.b), a: c.alpha ?? 1 } : undefined;
    };
    const x = convert(a);
    const y = convert(b);
    const canvas = convert(scheme === 'dark' ? 'black' : 'white');
    if (!x || !y || !canvas) return undefined;
    const background = over(y, canvas);
    return contrast(over(x, background), background);
  };
  const written = at((n) => n);
  const shown = at(Math.round);
  return written === undefined || shown === undefined ? undefined : Math.min(written, shown);
}

/** The one list of checked pairs, with each result, that the board and the brand kit both show for a theme. */
export function checkedPairs(
  theme: string,
  tokens: Token[],
  settings: SwashJson,
  floors: Floors,
): CheckedPair[] {
  const scheme = schemeOf(theme);
  return pairsOf(tokens.filter((t) => t.type === 'color')).map((pair) => ({
    ...pair,
    ratio: contrastOf(
      colourValue(pair.foreground, tokens, settings),
      pair.background
        ? colourValue(pair.background, tokens, settings)
        : scheme === 'dark'
          ? 'black'
          : 'white',
      scheme,
    ),
    floor: pair.edge ? floors.edge : floors.text,
    variables: {
      foreground: tokenName(pair.foreground.path, settings),
      background: pair.background && tokenName(pair.background.path, settings),
    },
  }));
}

/** A result as text: the number, then whether it meets its floor. */
export function resultLine({ ratio, floor }: Pick<CheckedPair, 'ratio' | 'floor'>): string {
  if (ratio === undefined) return '';
  return `${ratio.toFixed(2)} \u00b7 ${ratio >= floor ? `meets ${floor}` : `below ${floor}`}`;
}

/** A colour token's name as a pair is listed by: its path under `color`. */
export const roleName = (t: Token | undefined): string =>
  t?.path.replace(/^color\./, '') ?? 'canvas';

/** What names a pair on either page. */
export const pairKey = ({ foreground, background }: Pair): string =>
  `${roleName(foreground)} ${roleName(background)}`;

export function palette(
  tokens: Token[],
  overrides: Map<string, Token[]>,
  settings: SwashJson,
  floors: Floors,
): string {
  const colours = tokens.filter((t) => t.type === 'color');
  const main = settings.theme ?? 'light';
  const themes = [
    { name: main, tokens },
    ...[...overrides]
      .filter(([name]) => name !== main)
      .map(([name, changes]) => ({
        name,
        tokens: tokens.map((t) => changes.find((c) => c.path === t.path) ?? t),
      })),
  ];
  const find = (path: string) => colours.find((t) => t.path === path);
  const variable = (t: Token) => `var(${escape(tokenName(t.path, settings))})`;
  const value = (t: Token, ts: Token[]) => colourValue(t, ts, settings);
  /** A ratio line with its number set apart, so it reads before the name. */
  const figure = (line: string) => {
    const [n, status] = line.split(' \u00b7 ');
    return n ? `<b>${n}</b> \u00b7 ${status ?? ''}` : '';
  };
  /** A colour value as hex, with alpha when it is not opaque. */
  const hex = (v: string) => {
    const c = parse(v);
    if (!c) return v;
    return c.alpha !== undefined && c.alpha < 1 ? formatHex8(c) : formatHex(c);
  };
  const ground = groundOf(colours);
  const surface = projectSurface(colours);
  const levels = surfaceLevels(colours);
  const border = find('color.border');
  const text = ['color.ink', 'color.foreground', 'color.text'].map(find).find(Boolean);
  const muted = ['color.ink-muted', 'color.muted'].map(find).find(Boolean);
  const link = find('color.link');
  const fill = find('color.primary') ?? find('color.action');
  const onFill = fill && find(fill.path.replace(/\.([^.]+)$/, '.on-$1'));
  const step = (path: string) => path.split('.').at(-1) ?? '';
  const byStep = (a: string, b: string) => {
    const x = Number(step(a)),
      y = Number(step(b));
    const family = compareText(a.slice(0, a.lastIndexOf('.')), b.slice(0, b.lastIndexOf('.')));
    return family || (Number.isFinite(x) && Number.isFinite(y) ? x - y : compareText(a, b));
  };
  const families = new Map<string, Token[]>();
  for (const t of colours
    .filter((t) => !alias(t.value) && t.path.split('.').length > 2 && !levels.includes(t))
    .sort((a, b) => byStep(a.path, b.path))) {
    const family = t.path.split('.').slice(1, -1).join('.');
    families.set(family, [...(families.get(family) ?? []), t]);
  }
  const panels = themes
    .map(({ name, tokens: ts }) => {
      const scheme = schemeOf(name);
      const tiles = checkedPairs(name, ts, settings, floors)
        .map((pair) => {
          const { foreground: fg, background: bg, edge } = pair;
          const paint = bg ? `background:${variable(bg)};` : '';
          const data = `data-pair="${escape(pairKey(pair))}"`;
          const result = `<div class="palette-ratio">${figure(resultLine(pair))}</div>`;
          // An edge colour is only asked to show a control's outline, so it is drawn as one, not as words.
          if (edge)
            return `<div class="palette-text" ${data} data-edge data-floor="${pair.floor}" style="${paint}border:2px solid ${variable(fg)}"><span>${escape(fg.path)} around ${escape(bg?.path ?? 'canvas')}</span>${result}</div>`;
          if (bg && fg.path === bg.path.replace(/\.([^.]+)$/, '.on-$1'))
            return `<div class="palette-tile" ${data} style="${paint}color:${variable(fg)}"><span>${escape(bg.path)}</span>${result}</div>`;
          return `<div class="palette-text" ${data} style="${paint}color:${variable(fg)}"><span>${escape(fg.path)} on ${escape(bg?.path ?? 'canvas')}</span>${result}</div>`;
        })
        .join('');
      const card = surface
        ? `<div class="palette-card" style="background:${variable(surface)};${border ? `border-color:${variable(border)};` : ''}${text ? `color:${variable(text)};` : ''}"><h4>Heading</h4><p>Body text shows the palette in use.</p>${muted ? `<p style="color:${variable(muted)}">Muted text</p>` : ''}${link ? `<p><a class="palette-link" href="#tokens" style="color:${variable(link)}">Link</a></p>` : ''}${fill && onFill ? `<button type="button" class="palette-button" style="background:${variable(fill)};color:${variable(onFill)}">Button</button>` : ''}</div>`
        : '';
      const reads = (t: Token | undefined, on: Token, label: string) => {
        if (!t) return '';
        const ratio = contrastOf(value(t, ts), value(on, ts), scheme);
        const [n, status] = resultLine({ ratio, floor: floors.text }).split(' \u00b7 ');
        return `<span style="color:${variable(t)}">${label} ${n}${status?.startsWith('below') ? ` \u00b7 ${status}` : ''}</span>`;
      };
      const stack =
        levels.length > 1
          ? `<h4>Surface levels</h4><div class="palette-levels">${surfaceStack(colours, ground)
              .map(
                (t, i) =>
                  `<div class="palette-level" style="background:${variable(t)};--level:${i}${border ? `;border-color:${variable(border)}` : ''}"><strong${text ? ` style="color:${variable(text)}"` : ''}>${escape(t.path.replace(/^color\./, ''))}</strong>${reads(text, t, 'Text')}${reads(muted, t, 'Muted')}</div>`,
              )
              .join('')}</div>`
          : '';
      const usedBy = (path: string) =>
        ts
          .filter((x) => x.type === 'color' && alias(x.value) === path)
          .map((x) => x.path.replace(/^color\./, ''));
      const ink = (t: Token) => {
        const c = rgb(parse(value(t, ts)));
        if (!c) return 'black';
        const channel = (n: number) => Math.max(0, Math.min(1, n)) * 255;
        const background = over(
          { r: channel(c.r), g: channel(c.g), b: channel(c.b), a: c.alpha ?? 1 },
          {
            r: scheme === 'dark' ? 0 : 255,
            g: scheme === 'dark' ? 0 : 255,
            b: scheme === 'dark' ? 0 : 255,
            a: 1,
          },
        );
        const black = { r: 0, g: 0, b: 0, a: 1 };
        const white = { r: 255, g: 255, b: 255, a: 1 };
        return contrast(black, background) >= contrast(white, background) ? 'black' : 'white';
      };
      const strips = `<div class="palette-families">${[...families]
        .map(([family, items]) => {
          const uses = items
            .map((t) => ({ step: step(t.path), roles: usedBy(t.path) }))
            .filter((u) => u.roles.length);
          const mostUsed = Math.max(...items.map((t) => usedBy(t.path).length));
          const base = mostUsed
            ? items.find((t) => usedBy(t.path).length === mostUsed)
            : items[Math.floor((items.length - 1) / 2)];
          if (!base) return '';
          return `<div class="palette-strip"><div class="palette-band"><div class="palette-band-lead" style="background:${variable(base)};color:${ink(base)}"><strong>${escape(family)}</strong><span>${escape(step(base.path))} · ${escape(formatHex(parse(value(base, ts))) ?? value(base, ts))}</span></div><div class="palette-strips">${items.map((t) => `<div style="background:${variable(t)}"><span class="palette-chip${usedBy(t.path).length ? ' used' : ''}" title="${escape(`${family} ${step(t.path)}`)}" style="background:${variable(t)}"></span><span class="palette-step" style="color:${ink(t)}">${escape(step(t.path))}</span></div>`).join('')}</div></div>${uses.length ? `<ul class="palette-uses">${uses.map((u) => `<li><b>${escape(u.step)}</b><span>${escape(u.roles.join(', '))}</span></li>`).join('')}</ul>` : ''}</div>`;
        })
        .join('')}</div>`;
      const parts: [string, Token | undefined, string?][] = [
        ['Ground', ground],
        ['Surface', surface],
        ['Border', border],
        ['Text', text],
        ['Muted', muted],
        ['Link', link],
        ['Button', fill && onFill ? fill : undefined, onFill?.path],
      ];
      const key = surface
        ? `<dl class="palette-key">${parts
            .flatMap(([part, t, on]) =>
              t
                ? [
                    `<div><dt>${part}</dt><dd>${escape(t.path)}${on ? ` on ${escape(on)}` : ''}</dd></div>`,
                  ]
                : [],
            )
            .join('')}</dl>`
        : '';
      return `<div class="palette-panel" data-theme="${escape(name)}" style="${ground ? `background:${variable(ground)};` : 'background:Canvas;'}color-scheme:${scheme}${text ? `;color:${variable(text)}` : ''}"><div class="palette-content"><h3>${escape(name)}</h3>${ground ? '' : '<p>No ground token (color.ground or color.background).</p>'}<div class="palette-roles">${tiles}</div>${card}${key}${stack}${strips}</div></div>`;
    })
    .join('');
  const rows = colours
    .map((t) => {
      const tier = tierOf(t, tokens);
      const mainValue = value(t, tokens);
      const cells = themes
        .map((theme, i) => {
          const v = value(t, theme.tokens);
          const actual = theme.tokens.find((x) => x.path === t.path) ?? t;
          const ref = alias(actual.value);
          return `<td data-label="${escape(theme.name)}">${i && v === mainValue ? 'same' : `<span class="swatch" style="background:${escape(v)}"></span> ${escape(hex(v))}${ref ? `<div>→ ${escape(ref)}</div>` : ''}`}</td>`;
        })
        .join('');
      return `<tr><th scope="row">${escape(t.path)}<code class="palette-variable">${escape(tokenName(t.path, settings))}</code></th><td data-label="Tier">${tier}</td>${cells}</tr>`;
    })
    .join('');
  return `<div class="palette-panels">${panels}</div><div class="table palette-table"><table><thead><tr><th>Token</th><th>Tier</th>${themes.map((t) => `<th>${escape(t.name)}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table></div>`;
}
