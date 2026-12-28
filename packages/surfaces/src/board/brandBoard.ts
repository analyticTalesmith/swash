// From ../prism src/logic/board/brandBoard.ts at e84c223.
import { formatHex, parse, wcagContrast } from 'culori';
import { resolveTokenValue, type Brief, type SwashJson, type Token } from '@swash/design';
import { tokenName, tokenValue } from '@swash/system';
import type { z } from 'zod';
import { escape } from './escape';
import { projectSurface } from './surfaces';

export type BrandParts = {
  /** The mark on the ground, on each role colour and in each extra theme. */
  tiles: string;
  /** The mark on the ground. */
  hero: string;
  /** The mark on each role colour. */
  onRoles: string;
  /** Each role colour by name: the mark on it, and the paint (fill and its text colour) that sets a ground in it. */
  roleList: { name: string; tile: string; paint: string }[];
  /** The name of the colour that sets the action, such as `primary`. */
  action: string | undefined;
  strip: string;
  type: string;
  bodyCard: string;
  registers: string;
  hint: string;
  /** The brand in use, one figure each. */
  uses: { app: string; browser: string; social: string };
  mark: string;
  /** The kit's ground, text, muted, edge, surface and action colours and its faces, as `--g-*` declarations. */
  vars: string;
  rows: number;
  radius: string;
};

/**
 * The brand kit's pieces: the mark on each colour, the colours by weight, the type, the registers and the brand
 * in use. `logo` is the text of design/brand/logo.svg, written in as a data address: a browser refuses a mask read
 * from a file on disk. Null when the kit has no colour.
 */
export function brandParts(
  tokens: readonly Token[],
  themes: readonly string[],
  settings: SwashJson,
  brief: z.infer<typeof Brief> | null,
  logo: string | null,
): BrandParts | null {
  const colours = tokens.filter((t) => t.type === 'color');
  if (!colours.length) return null;
  const find = (path: string) => colours.find((t) => t.path === path);
  const variable = (t: Token) => `var(${escape(tokenName(t.path, settings))})`;
  const resolved = (t: Token) =>
    tokenValue(t.type, resolveTokenValue(t, [...tokens]), settings) ?? '';
  const hex = (t: Token) => {
    const c = parse(resolved(t));
    return c ? formatHex(c) : resolved(t);
  };
  const ground = ['color.ground', 'color.background', 'color.bg'].map(find).find(Boolean);
  const text = ['color.ink', 'color.foreground', 'color.text'].map(find).find(Boolean);
  const surface = projectSurface(colours);
  const fonts = tokens.filter((t) => t.type === 'fontFamily');
  const display =
    fonts.find((t) => t.path === 'font.display') ??
    fonts.find((t) => t.path === 'font.heading') ??
    fonts[0];
  const body = fonts.find((t) => ['font.body', 'font.text', 'font.sans'].includes(t.path));
  const familyName = (t: Token) =>
    escape(String(Array.isArray(t.value) ? (t.value[0] as unknown) : t.value));
  const face = display ? `font-family:${variable(display)}` : '';
  const name = brief?.name;
  const source = logo ? escape(`data:image/svg+xml,${encodeURIComponent(logo)}`) : '';
  const mark = logo
    ? `<span class="brand-mark brand-logo" role="img" aria-label="${escape(name ?? 'Logo')}" style="-webkit-mask:url(&quot;${source}&quot;) center/contain no-repeat;mask:url(&quot;${source}&quot;) center/contain no-repeat;background:currentColor"></span>`
    : `<span class="brand-mark"${face ? ` style="${face}"` : ''}>${escape(name ?? 'Aa')}</span>`;
  const paint = (fill: Token | undefined, ink: Token | undefined) =>
    [fill ? `background:${variable(fill)}` : '', ink ? `color:${variable(ink)}` : '']
      .filter(Boolean)
      .join(';');
  const tile = (style: string, caption: string, extra = '', theme = '') =>
    `<figure class="brand-tile${extra ? ` ${extra}` : ''}"${theme ? ` data-theme="${escape(theme)}"` : ''}${style ? ` style="${style}"` : ''}>${mark}<figcaption>${escape(caption)}</figcaption></figure>`;
  const named = (t: Token) => t.path.split('.').at(-1) ?? '';
  const roles = colours.flatMap((role) => {
    const on = find(role.path.replace(/\.([^.]+)$/, '.on-$1'));
    return on && role !== ground ? [{ role, on }] : [];
  });
  const isRole = (t: Token) => t.path.split('.').length === 2 && !named(t).startsWith('on-');
  const weighted: [Token, number][] = [
    ...(ground ? [[ground, 6] as [Token, number]] : []),
    ...(surface ? [[surface, 3] as [Token, number]] : []),
    ...(text ? [[text, 2] as [Token, number]] : []),
    ...roles.map(({ role }) => [role, 1.5] as [Token, number]),
  ];
  const others = colours.filter((t) => isRole(t) && !weighted.some(([w]) => w === t));
  /** The label colour on a block: its own partner, else whichever of the text and the ground reads better. */
  const ink = (t: Token) => {
    const partner = roles.find((r) => r.role === t)?.on;
    if (partner) return partner;
    const candidates = [text, ground].filter((c): c is Token => Boolean(c) && c !== t);
    const contrast = (c: Token) => wcagContrast(resolved(c), resolved(t));
    return candidates.sort((a, b) => contrast(b) - contrast(a))[0];
  };
  const strip = [...weighted, ...others.map((t) => [t, 1] as [Token, number])]
    .map(([t, grow]) => {
      const label = ink(t);
      return `<div class="brand-block" style="flex-grow:${grow};background:${variable(t)}${label ? `;color:${variable(label)}` : ''}"><span class="brand-block-name">${escape(named(t))}</span><span class="brand-block-value">${escape(hex(t))}</span></div>`;
    })
    .join('');
  const card = paint(ground, text);
  const weights = tokens.filter((t) => t.type === 'fontWeight');
  const weightRow = `<div class="brand-weights">${(weights.length ? weights : [undefined])
    .map(
      (w) =>
        `<div><div class="brand-weight" style="${[face, w ? `font-weight:${variable(w)}` : ''].filter(Boolean).join(';')}">AaBbCcDdEe</div>${w ? `<div class="brand-weight-name">${escape(named(w))}</div>` : ''}</div>`,
    )
    .join('')}</div>`;
  const specimen = (t: Token | undefined, role: string, sample: string, extra: string) =>
    `<div class="brand-card ${extra}"${card ? ` style="${card}"` : ''}><div class="brand-type-head"><span class="brand-aa"${t ? ` style="font-family:${variable(t)}"` : ''}>Aa</span><div><strong class="brand-face">${t ? familyName(t) : 'System font'}</strong><span class="brand-role">${role}</span></div></div>${sample ? `<p class="brand-type-sample"${t ? ` style="font-family:${variable(t)}"` : ''}>${escape(sample)}</p>` : ''}${extra === 'brand-type' ? weightRow : ''}</div>`;
  const type = specimen(display, 'Display', brief?.job ?? name ?? '', 'brand-type');
  const bodyCard =
    body && body !== display ? specimen(body, 'Body', brief?.audience ?? '', 'brand-body') : '';
  const registers = brief?.registers
    ? `<div class="brand-card brand-registers"${card ? ` style="${card}"` : ''}>${brief.registers.map((r) => `<p class="brand-register"${face ? ` style="${face}"` : ''}>${escape(r)}</p>`).join('')}<p class="brand-job">Registers from the brief</p></div>`
    : '';
  const hint =
    !logo && !name
      ? '<p class="muted">Add a name to the brief, or design/brand/logo.svg, to show the mark here.</p>'
      : '';
  const action =
    roles.find(({ role }) =>
      ['color.primary', 'color.action', 'color.accent', 'color.brand'].includes(role.path),
    ) ?? roles[0];
  const actionPaint = action ? paint(action.role, action.on) : paint(ground, text);
  const initial = escape(name ? (Array.from(name)[0] ?? 'Aa') : 'Aa');
  const iconMark = logo ? mark : `<span${face ? ` style="${face}"` : ''}>${initial}</span>`;
  const icon = (small = false) =>
    `<div class="brand-app-icon${small ? ' brand-app-small' : ''}" style="${actionPaint}">${iconMark}</div>`;
  const fallbackMix = `color-mix(in srgb, ${text ? variable(text) : 'currentColor'} 6%, ${ground ? variable(ground) : 'transparent'})`;
  const edge = find('color.border');
  const muted = ['color.ink-muted', 'color.muted', 'color.text-muted'].map(find).find(Boolean);
  const browserStyle = `--brand-surface:${surface ? variable(surface) : fallbackMix};--brand-edge:${edge ? variable(edge) : `color-mix(in srgb, ${text ? variable(text) : 'currentColor'} 25%, ${ground ? variable(ground) : 'transparent'})`};--brand-muted:${muted ? variable(muted) : `color-mix(in srgb, ${text ? variable(text) : 'currentColor'} 60%, ${ground ? variable(ground) : 'transparent'})`}`;
  const uses = {
    app: `<figure class="brand-use brand-use-app" style="${card}"><div class="brand-use-stage" aria-hidden="true">${icon()}${icon(true)}</div><figcaption>App icon</figcaption></figure>`,
    browser: `<figure class="brand-use brand-use-browser" style="${card}"><div class="brand-use-stage" aria-hidden="true"><div class="brand-browser" style="${browserStyle}"><div class="brand-tab-strip"><span class="brand-tab" style="${card}"><span class="brand-favicon" style="${actionPaint}">${iconMark}</span><span class="brand-tab-name"${body ? ` style="font-family:${variable(body)}"` : ''}>${escape(name ?? 'Aa')}</span><span class="brand-close">×</span></span></div><div class="brand-address">${escape(name ? `${name.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '')}.com` : 'example.com')}</div></div></div><figcaption>Browser tab</figcaption></figure>`,
    social: `<figure class="brand-use brand-use-social" style="${actionPaint}"><div class="brand-social" aria-hidden="true">${mark}<p class="brand-social-job"${face ? ` style="${face}"` : ''}>${escape(brief?.job ?? name ?? 'Aa')}</p></div><figcaption>Social card</figcaption></figure>`,
  };
  const corners = tokens.filter((t) => t.path.startsWith('radius.'));
  const corner =
    ['radius.panel', 'radius.card', 'radius.control']
      .map((p) => corners.find((t) => t.path === p))
      .find(Boolean) ?? corners[0];
  const roleList = roles.map(({ role, on }) => ({
    name: named(role),
    tile: tile(paint(role, on), `on ${named(role)}`),
    paint: paint(role, on),
  }));
  const onRoles = roleList.map((r) => r.tile).join('');
  const hero = tile(card, `on ${ground ? named(ground) : 'canvas'}`, 'brand-hero');
  const onThemes = themes.map((theme) => tile(card, `${theme} theme`, '', theme)).join('');
  return {
    tiles: hero + onRoles + onThemes,
    hero,
    onRoles,
    roleList,
    action: action ? named(action.role) : undefined,
    strip,
    type,
    bodyCard,
    registers,
    hint,
    uses,
    mark,
    vars: [
      ['ground', ground],
      ['ink', text],
      ['muted', muted],
      ['edge', edge],
      ['surface', surface],
      ['action', action?.role],
      ['on-action', action?.on],
      ['display', display],
      ['body', body ?? display],
    ]
      .flatMap(([name, t]) => (t ? [`--g-${name as string}:${variable(t as Token)}`] : []))
      .join(';'),
    rows: Math.max(2, roles.length + themes.length),
    radius: corner ? variable(corner) : '',
  };
}

/** The Brand kit view's first part: the mark on each colour, the colours by weight, the type and the registers. */
export function brandBoard(
  tokens: readonly Token[],
  themes: readonly string[],
  settings: SwashJson,
  brief: z.infer<typeof Brief> | null,
  logo: string | null,
): string {
  const p = brandParts(tokens, themes, settings, brief, logo);
  if (!p) return '';
  const { app, browser, social } = p.uses;
  return `<div class="brand-board${p.bodyCard ? '' : ' brand-one-face'}" style="--brand-rows:${p.rows}${p.radius ? `;--brand-radius:${p.radius}` : ''}">${p.tiles}<div class="brand-strip">${p.strip}</div>${p.type}${p.bodyCard}${p.registers}${p.hint}<div class="brand-applied">${app}${browser}${social}</div></div>`;
}
