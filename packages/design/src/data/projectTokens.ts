// From ../prism src/logic/project/projectTokens.ts at e84c223: the token model's CSS names, values and projection,
// pure, so the checks and system modules both import them from here (checks-module, 2026-12-12).
import { alias, parseTokens, tokenReferences, weights, type Token } from './tokens';
import type { SwashJson } from '../schemas/swashJson';

import {
  HEADER,
  GENERATED_DESCRIPTION,
  RESOLVER_FILE,
  resolverJson,
  TOKEN_FILE,
  THEME_FILE,
} from './generatedFiles';
export const omitted = new Set(['strokeStyle', 'border', 'transition', 'gradient', 'typography']);
const generic = new Set([
  'serif',
  'sans-serif',
  'monospace',
  'cursive',
  'fantasy',
  'system-ui',
  'ui-serif',
  'ui-sans-serif',
  'ui-monospace',
  'ui-rounded',
  'emoji',
  'math',
  'fangsong',
]);
const namespaces = new Set([
  'color',
  'spacing',
  'radius',
  'shadow',
  'font',
  'text',
  'font-weight',
  'leading',
  'tracking',
  'ease',
  'breakpoint',
]);
const shadcn = [
  'background',
  'foreground',
  'card',
  'card-foreground',
  'popover',
  'popover-foreground',
  'primary',
  'primary-foreground',
  'secondary',
  'secondary-foreground',
  'muted',
  'muted-foreground',
  'accent',
  'accent-foreground',
  'destructive',
  'border',
  'input',
  'ring',
  'chart-1',
  'chart-2',
  'chart-3',
  'chart-4',
  'chart-5',
  'sidebar',
  'sidebar-foreground',
  'sidebar-primary',
  'sidebar-primary-foreground',
  'sidebar-accent',
  'sidebar-accent-foreground',
  'sidebar-border',
  'sidebar-ring',
  'radius',
];

/** The selectors that force a theme: its `data-theme`, and shadcn's `.dark` class for the dark theme. */
export function themeSelectors(theme: string, config: Pick<SwashJson, 'maps'>): string[] {
  return [
    `[data-theme="${theme}"]`,
    ...(theme === 'dark' && config.maps?.includes('shadcn') ? ['.dark'] : []),
  ];
}

export function tokenName(
  path: string,
  config: Pick<SwashJson, 'orgPrefix' | 'projectPrefix'>,
): string {
  const prefix = [config.orgPrefix, config.projectPrefix].filter(Boolean).join('-');
  return `--${prefix ? `${prefix}-` : ''}${path.replaceAll('.', '-')}`;
}

/**
 * What Tailwind v4 calls each part of a type step: the size is `--text-<step>` itself, and the rest are companions the
 * `text-<step>` utility applies with it.
 */
const TEXT_PARTS: Record<string, string> = {
  size: '',
  leading: '--line-height',
  weight: '--font-weight',
  tracking: '--letter-spacing',
};

/** The name a token has in Tailwind's theme, or nothing when Tailwind has no namespace for its group. */
export function tailwindName(path: string): string | undefined {
  const parts = path.split('.');
  if (!namespaces.has(parts[0] ?? '')) return undefined;
  const companion =
    parts[0] === 'text' && parts.length > 2 ? TEXT_PARTS[parts.at(-1) ?? ''] : undefined;
  return companion === undefined
    ? `--${parts.join('-')}`
    : `--${parts.slice(0, -1).join('-')}${companion}`;
}

/** Four decimals is how the colour generator rounds a component, so a hex can be this far from its 8-bit step. */
const HEX_TOLERANCE = 0.00005 + 1e-9;

/**
 * An opaque sRGB color as its hex, only when it is that hex to four decimals: a hex token comes back as the hex, and a
 * color between two 8-bit steps, or outside sRGB, is left for the caller to write in full.
 */
function exactHex(components: readonly unknown[]): string | undefined {
  const bytes = components.map((c) => {
    if (typeof c !== 'number') return undefined;
    const byte = Math.round(c * 255);
    return byte >= 0 && byte <= 255 && Math.abs(c - byte / 255) <= HEX_TOLERANCE ? byte : undefined;
  });
  if (bytes.some((byte) => byte === undefined)) return undefined;
  return `#${bytes.map((byte) => (byte ?? 0).toString(16).padStart(2, '0')).join('')}`;
}

export function tokenValue(
  type: string,
  input: unknown,
  config: Pick<SwashJson, 'orgPrefix' | 'projectPrefix'>,
): string | null {
  if (omitted.has(type)) return null;
  const ref = (path: string) => `var(${tokenName(path, config)})`;
  const value = (type: string, input: unknown): string => {
    const target = alias(input);
    if (target) return ref(target);
    if (type === 'color') {
      const c = input as { colorSpace: string; components: unknown[]; alpha?: number };
      const alpha = c.alpha !== undefined && c.alpha < 1 ? ` / ${c.alpha}` : '';
      const hex = c.colorSpace === 'srgb' && !alpha ? exactHex(c.components) : undefined;
      if (hex) return hex;
      const parts = c.components.join(' ');
      return ['srgb', 'srgb-linear', 'display-p3'].includes(c.colorSpace)
        ? `color(${c.colorSpace} ${parts}${alpha})`
        : `${c.colorSpace}(${parts}${alpha})`;
    }
    if (type === 'dimension' || type === 'duration') {
      const d = input as { value: number; unit: string };
      return `${d.value}${d.unit}`;
    }
    if (type === 'fontFamily')
      return (Array.isArray(input) ? input : [input])
        .map((f: string) => (generic.has(f) ? f : JSON.stringify(f)))
        .join(', ');
    if (type === 'fontWeight') return String(typeof input === 'string' ? weights[input] : input);
    if (type === 'cubicBezier') return `cubic-bezier(${(input as number[]).join(', ')})`;
    if (type === 'shadow')
      return (Array.isArray(input) ? input : [input])
        .map(
          (part: Record<string, unknown>) =>
            `${part.inset ? 'inset ' : ''}${['offsetX', 'offsetY', 'blur', 'spread'].map((k) => value('dimension', part[k])).join(' ')} ${value('color', part.color)}`,
        )
        .join(', ');
    return String(input);
  };
  return value(type, input);
}

/**
 * Tailwind v4's `dark:` variant on the selectors the dark theme uses (`themeSelectors`), so a utility and the token
 * switch agree. With no `data-theme` on the root the system setting decides, as it does for the tokens. Nothing when
 * dark is not an extra theme: a dark main theme is the default there, and a `dark:` variant keyed to a switch would
 * be wrong.
 */
function darkVariant(
  themes: ReadonlyMap<string, unknown>,
  config: Pick<SwashJson, 'maps'>,
): string[] {
  if (!themes.has('dark')) return [];
  const { forced, system } = darkSelectors(config);
  return [
    '@custom-variant dark {',
    `  &:where(${forced}) {`,
    '    @slot;',
    '  }',
    '  @media (prefers-color-scheme: dark) {',
    `    &:where(${system}) {`,
    '      @slot;',
    '    }',
    '  }',
    '}',
    '',
  ];
}

/**
 * What a `dark:` variant matches, for Tailwind v4 and v3 alike: an element under the dark theme's switch, or under a
 * root with no `data-theme` when the system setting is dark.
 */
export function darkSelectors(config: Pick<SwashJson, 'maps'>): { forced: string; system: string } {
  return {
    forced: themeSelectors('dark', config)
      .flatMap((selector) => [selector, `${selector} *`])
      .join(', '),
    system: ':root:not([data-theme]), :root:not([data-theme]) *',
  };
}

export function projectTokens(
  tokenFiles: readonly { file: string; data: unknown }[],
  config: Pick<SwashJson, 'orgPrefix' | 'projectPrefix' | 'maps' | 'theme' | 'tailwindVersion'>,
): ReadonlyMap<string, string> {
  const name = (path: string) => tokenName(path, config);
  const ref = (path: string) => `var(${name(path)})`;
  const value = (type: string, input: unknown) => tokenValue(type, input, config);
  const mainFiles = tokenFiles
    .filter(({ file }) => TOKEN_FILE.test(file))
    .sort((a, b) => (a.file < b.file ? -1 : a.file > b.file ? 1 : 0));
  const { tokens } = parseTokens(mainFiles);
  const themes = new Map<string, typeof mainFiles>();
  for (const file of [...tokenFiles].sort((a, b) =>
    a.file < b.file ? -1 : a.file > b.file ? 1 : 0,
  )) {
    const name = THEME_FILE.exec(file.file)?.[1];
    if (name) themes.set(name, [...(themes.get(name) ?? []), file]);
  }
  const result = new Map<string, string>();
  const wrap = (notes: string[], body: string[]) => [HEADER, ...notes, '', ...body, ''].join('\n');
  const groups: string[] = [];
  for (const file of mainFiles) {
    const group =
      file.file
        .split('/')
        .at(-1)
        ?.replace(/\.json$/, '') ?? '';
    groups.push(group);
    const own = tokens.filter((t) => t.file === file.file);
    const types = [...new Set(own.filter((t) => omitted.has(t.type)).map((t) => t.type))].sort();
    const notes = types.map(
      (type) =>
        `/* Not projected yet (${type} type): ${own
          .filter((t) => t.type === type)
          .map((t) => t.path)
          .join(', ')} */`,
    );
    const lines = own
      .filter((t) => !omitted.has(t.type))
      .map(
        (t) =>
          `    ${name(t.path)}: ${value(t.type, t.value)}${t.unit && !alias(t.value) ? t.unit : ''};`,
      );
    result.set(
      `design/css/${group}.css`,
      wrap(notes, ['@layer tokens {', '  :root {', ...lines, '  }', '}']),
    );
  }
  if (groups.length)
    result.set(
      'design/css/index.css',
      wrap(
        [],
        [
          '@layer tokens;',
          ...groups.sort().map((group) => `@import "${group}.css";`),
          ...[...themes.keys()].sort().map((theme) => `@import "theme-${theme}.css";`),
          ...(themes.size
            ? [
                '@layer tokens {',
                '  :root {',
                `    color-scheme: ${config.theme ?? 'light'};`,
                '  }',
                '}',
              ]
            : []),
        ],
      ),
    );
  if (mainFiles.length) {
    const mainTheme = config.theme ?? 'light';
    const refs = (files: typeof mainFiles) =>
      files.map(({ file }) => ({ $ref: `../tokens/${file.slice('design/tokens/'.length)}` }));
    const contexts: Record<string, { $ref: string }[]> = { [mainTheme]: [] };
    for (const [name, files] of [...themes.entries()].sort(([a], [b]) =>
      a < b ? -1 : a > b ? 1 : 0,
    ))
      contexts[name] = refs(files);
    const resolver = {
      version: '2025.10',
      description: GENERATED_DESCRIPTION,
      sets: { main: { sources: refs(mainFiles) } },
      ...(themes.size ? { modifiers: { theme: { contexts, default: mainTheme } } } : {}),
      resolutionOrder: [
        { $ref: '#/sets/main' },
        ...(themes.size ? [{ $ref: '#/modifiers/theme' }] : []),
      ],
    };
    result.set(RESOLVER_FILE, resolverJson(resolver));
  }
  for (const [theme, files] of themes) {
    const overrides = parseTokens(files, tokens).tokens.filter((t) => !omitted.has(t.type));
    const overridden = new Set(overrides.map((t) => t.path));
    const dependent = tokens.filter(
      (t) =>
        !overridden.has(t.path) &&
        !omitted.has(t.type) &&
        overrides.some((o) => tokenReferences(t, o.path, tokens)),
    );
    const lines = [...overrides, ...dependent].map(
      (t) =>
        `${name(t.path)}: ${value(t.type, t.value)}${t.unit && !alias(t.value) ? t.unit : ''};`,
    );
    const device = theme === 'light' || theme === 'dark';
    const declarations = [...lines, ...(device ? [`color-scheme: ${theme};`] : [])];
    const selector = themeSelectors(theme, config).join(', ');
    const body = [
      '@layer tokens {',
      ...(device
        ? [
            `  @media (prefers-color-scheme: ${theme}) {`,
            '    :root:not([data-theme]) {',
            ...declarations.map((line) => `      ${line}`),
            '    }',
            '  }',
          ]
        : []),
      `  ${selector} {`,
      ...declarations.map((line) => `    ${line}`),
      '  }',
      '}',
    ];
    result.set(`design/css/theme-${theme}.css`, wrap([], body));
  }
  const projected = tokens.filter((t) => !omitted.has(t.type));
  if (config.maps?.includes('tailwind')) {
    const missing = [
      ...new Set(
        projected.filter((t) => !tailwindName(t.path)).map((t) => t.path.split('.')[0] ?? ''),
      ),
    ].sort();
    const notes = missing.length
      ? [`/* Not mapped (no Tailwind namespace): ${missing.join(', ')} */`]
      : [];
    const lines = projected.flatMap((t) => {
      const variable = tailwindName(t.path);
      return variable ? [`  ${variable}: ${ref(t.path)};`] : [];
    });
    // Tailwind v3 has no `@theme`; its config is in the maps (projectMaps).
    if (config.tailwindVersion !== 3)
      result.set(
        'design/css/tailwind.css',
        // Only the brand's colours exist: Tailwind's default palette is cleared before the token colours.
        wrap(notes, [
          ...darkVariant(themes, config),
          '@theme {',
          '  --color-*: initial;',
          ...lines,
          '}',
        ]),
      );
  }
  if (config.maps?.includes('shadcn')) {
    const found = new Map(projected.map((t: Token) => [t.path, t]));
    const path = (n: string) => (n === 'radius' ? 'radius.base' : `color.${n}`);
    const missing = shadcn.filter((n) => !found.has(path(n)));
    const notes = missing.length
      ? [`/* No token for: ${missing.map((n) => `--${n}`).join(', ')} */`]
      : [];
    const lines = shadcn.filter((n) => found.has(path(n))).map((n) => `  --${n}: ${ref(path(n))};`);
    result.set('design/css/shadcn.css', wrap(notes, [':root {', ...lines, '}']));
  }
  return result;
}
