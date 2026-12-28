// From ../prism src/logic/tune/tune.ts at e84c223. The tune panel runs this in the page, so it imports only the
// design module's browser contract.
import { THEME_FILE, TOKEN_FILE, projectTokens, type SwashJson } from '@swash/design/browser';

/** The swash.json settings the projected CSS depends on. */
export type ProjectConfig = Pick<SwashJson, 'orgPrefix' | 'projectPrefix' | 'maps' | 'theme'>;
export interface TuneToken {
  path: string;
  type: string;
  value: unknown;
  variable: string;
  group: string;
  /** The value as projected into CSS, before any move. */
  css?: string;
}
type Valued = Pick<TuneToken, 'path' | 'value'>;

export const target = (value: unknown): string | undefined =>
  typeof value === 'string' ? /^\{([^{}]+)\}$/.exec(value)?.[1] : undefined;

function reaches(tokens: readonly Valued[], from: string, to: string): boolean {
  const visited = new Set<string>();
  let current: string | undefined = from;
  while (current && !visited.has(current)) {
    if (current === to) return true;
    visited.add(current);
    current = target(tokens.find((t) => t.path === current)?.value);
  }
  return false;
}

/** reference holds a value, semantic points at one, component points at an alias. */
export function tier(
  token: Valued,
  tokens: readonly Valued[],
): 'reference' | 'semantic' | 'component' {
  const ref = target(token.value);
  return !ref
    ? 'reference'
    : target(tokens.find((t) => t.path === ref)?.value)
      ? 'component'
      : 'semantic';
}

export function choices(token: TuneToken, tokens: readonly TuneToken[]): TuneToken[] {
  return tokens.filter(
    (other) => other.type === token.type && !reaches(tokens, other.path, token.path),
  );
}

export function affected(tokens: readonly TuneToken[], path: string): TuneToken[] {
  return tokens.filter((t) => reaches(tokens, t.path, path));
}

export function scale(tokens: readonly TuneToken[], group: string, factor: number): TuneToken[] {
  return tokens
    .filter((t) => t.group === group && t.type === 'dimension' && !target(t.value))
    .map((t) => {
      const value = t.value as { value: number; unit: string };
      return { ...t, value: { ...value, value: value.value * factor } };
    });
}

/**
 * The colour tokens as role pairs, then the rest: each role with its `on-` partner, and the
 * ground (`color.ground`, `color.background` or `color.bg`) with the text colour.
 */
export function rolePairs(tokens: readonly TuneToken[]): {
  pairs: { name: string; role: TuneToken; on: TuneToken }[];
  rest: TuneToken[];
} {
  const colours = tokens.filter((t) => t.type === 'color');
  const find = (path: string) => colours.find((t) => t.path === path);
  const pairs: { name: string; role: TuneToken; on: TuneToken }[] = [];
  const ground = ['color.ground', 'color.background', 'color.bg'].map(find).find(Boolean);
  const text = ['color.ink', 'color.foreground', 'color.text'].map(find).find(Boolean);
  if (ground && text)
    pairs.push({ name: ground.path.split('.').at(-1) ?? '', role: ground, on: text });
  for (const role of colours) {
    const on = find(role.path.replace(/\.([^.]+)$/, '.on-$1'));
    if (on && role !== ground) pairs.push({ name: role.path.split('.').at(-1) ?? '', role, on });
  }
  const paired = new Set(pairs.flatMap((p) => [p.role, p.on]));
  return { pairs, rest: colours.filter((t) => !paired.has(t)) };
}

export type Change = {
  theme: string;
  path: string;
  group: string;
  type: string;
  from: unknown;
  to: unknown;
};

/** Every value that differs from the page as written: main-theme moves, and moves a theme overrides. */
export function changes(
  original: Readonly<Record<string, readonly TuneToken[]>>,
  current: Readonly<Record<string, readonly TuneToken[]>>,
  overrides: Readonly<Record<string, readonly string[]>>,
  main: string,
): Change[] {
  return Object.entries(current).flatMap(([theme, tokens]) =>
    tokens
      .filter((t) => theme === main || overrides[theme]?.includes(t.path))
      .flatMap((t) => {
        const before = original[theme]?.find((o) => o.path === t.path);
        return before && JSON.stringify(before.value) === JSON.stringify(t.value)
          ? []
          : [
              {
                theme,
                path: t.path,
                group: t.group,
                type: t.type,
                from: before?.value,
                to: t.value,
              },
            ];
      }),
  );
}

/** One change as the note and the kit notes write it: `<path>: <old> → <new>`, the theme after an extra theme's path. */
export const changeLine = (c: Change, main: string): string =>
  `${c.path}${c.theme === main ? '' : ` (${c.theme})`}: ${shown(c.from)} → ${shown(c.to)}`;

const shown = (value: unknown): string => {
  if (typeof value === 'object' && value !== null) {
    const v = value as {
      colorSpace?: string;
      components?: unknown[];
      alpha?: number;
      value?: number;
      unit?: string;
    };
    if (v.colorSpace && v.components)
      return `${v.colorSpace}(${v.components.join(' ')}${v.alpha !== undefined ? ` / ${v.alpha}` : ''})`;
    if (v.unit !== undefined) return `${v.value}${v.unit}`;
  }
  return typeof value === 'string' ? value : JSON.stringify(value);
};

function holds(data: unknown, path: string): boolean {
  let node = data;
  for (const part of path.split('.')) {
    if (typeof node !== 'object' || node === null || !(part in node)) return false;
    node = (node as Record<string, unknown>)[part];
  }
  return typeof node === 'object' && node !== null && '$value' in node;
}

function set(data: Record<string, unknown>, change: Change): void {
  let node = data;
  const parts = change.path.split('.');
  for (const part of parts.slice(0, -1)) {
    node[part] ??= {};
    node = node[part] as Record<string, unknown>;
  }
  const last = parts.at(-1) ?? '';
  const token = node[last] as Record<string, unknown> | undefined;
  if (token) token.$value = change.to;
  else node[last] = { $type: change.type, $value: change.to };
}

/**
 * What a Save writes, by path inside `design/`: whole token files with only the changed values
 * different, every file the project tool projects from them, and a note in `work/<id>/tune.md`.
 */
export function saved(
  files: Readonly<Record<string, unknown>>,
  kept: readonly Change[],
  main: string,
  config: ProjectConfig,
  now: Date,
  failures: readonly string[] = [],
): { id: string; files: Record<string, string> } {
  const two = (n: number) => String(n).padStart(2, '0');
  const id = `tune-${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}-${two(now.getHours())}${two(now.getMinutes())}`;
  const written: Record<string, Record<string, unknown>> = {};
  for (const change of kept) {
    const folder =
      change.theme === main ? 'design/tokens/' : `design/tokens/themes/${change.theme}/`;
    const file =
      Object.keys(files).find(
        (f) =>
          f.startsWith(folder) &&
          !f.slice(folder.length).includes('/') &&
          holds(files[f], change.path),
      ) ?? `${folder}${change.group}.json`;
    written[file] ??= structuredClone((files[file] ?? {}) as Record<string, unknown>);
    set(written[file], change);
  }
  const out: Record<string, string> = {};
  for (const [file, data] of Object.entries(written).sort(([a], [b]) =>
    a < b ? -1 : a > b ? 1 : 0,
  ))
    out[file.replace(/^design\//, '')] = `${JSON.stringify(data, null, 2)}\n`;
  const tokenFiles = Object.entries({
    ...files,
    ...Object.fromEntries(
      Object.entries(out).map(([f, text]) => [`design/${f}`, JSON.parse(text) as unknown]),
    ),
  })
    .filter(([file]) => TOKEN_FILE.test(file) || THEME_FILE.test(file))
    .map(([file, data]) => ({ file, data }));
  for (const [file, text] of projectTokens(tokenFiles, config))
    out[file.replace(/^design\//, '')] = text;
  out[`work/${id}/tune.md`] = [
    '# Tuned tokens',
    '',
    ...kept.map((c) => `- ${changeLine(c, main)}`),
    ...(failures.length
      ? ['', '## Below the contrast floor when saved', '', ...failures.map((f) => `- ${f}`)]
      : []),
    '',
  ].join('\n');
  return { id, files: out };
}
