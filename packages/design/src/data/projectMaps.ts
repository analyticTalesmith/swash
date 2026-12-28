// The token map and the component map (YAML since 2026-12-15, with the owner's yes):
// two generated files an agent reads before it writes code, so it finds the token and the component by the job and
// knows what exists. YAML is exact to parse and shorter to read than the tables it replaced. Pure, like
// projectTokens, so the project tool writes them and the generated-files check compares with them.
import { stringify } from 'yaml';
import { parseFrontMatter } from './frontMatter';
import {
  MAP_HEADER,
  TAILWIND_CONFIG_FILE,
  TAILWIND_CONFIG_HEADER,
  TOKEN_FILE,
} from './generatedFiles';
import { darkSelectors, omitted, tailwindName, tokenName } from './projectTokens';
import { readSections, sectionText } from './sections';
import { parseTokens, type Token } from './tokens';
import { ComponentEntry } from '../schemas/componentEntry';
import type { SwashJson } from '../schemas/swashJson';

export const TOKEN_MAP_FILE = 'design/maps/tokens.yaml';
export const COMPONENT_MAP_FILE = 'design/maps/components.yaml';

type MapConfig = Pick<SwashJson, 'orgPrefix' | 'projectPrefix' | 'maps' | 'tailwindVersion'>;

const compare = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);
/** One line of text: a map entry's job reads on one line. */
const oneLine = (text: string): string => text.replace(/\s+/g, ' ').trim();
const yaml = (value: unknown): string => stringify(value, { lineWidth: 0 });

/**
 * The two maps for the main token files and the component entries ({ file, text } for each
 * `design/components/*.md`). Nothing when there are no token files, as with the CSS. No value is written, so a
 * map reads the same in every theme.
 */
export function projectMaps(
  tokenFiles: readonly { file: string; data: unknown }[],
  componentFiles: readonly { file: string; text: string }[],
  config: MapConfig,
): ReadonlyMap<string, string> {
  const mainFiles = tokenFiles.filter(({ file }) => TOKEN_FILE.test(file));
  if (!mainFiles.length) return new Map();
  const { tokens } = parseTokens(mainFiles);
  return new Map([
    [TOKEN_MAP_FILE, tokenMap(tokens, config)],
    [COMPONENT_MAP_FILE, componentMap(componentFiles)],
    ...(config.maps?.includes('tailwind') && config.tailwindVersion === 3
      ? [[TAILWIND_CONFIG_FILE, tailwindV3Config(tokens, config)] as const]
      : []),
  ]);
}

/**
 * The Tailwind v3 config: each colour token as a colour that reads its CSS variable, so a utility follows whichever
 * theme is on, and `darkMode` as the same variant the v4 CSS declares (the dark theme's switch, and the system setting
 * under a root with no `data-theme`; the 'variant' form needs Tailwind 3.4.1). The colours are `theme.colors`, not
 * `theme.extend.colors`, so only the brand's colours exist. Colours only, as the v4 file's other namespaces have no v3
 * theme key to point to without a mapping of their own.
 */
function tailwindV3Config(all: readonly Token[], config: MapConfig): string {
  const colours: Record<string, unknown> = {};
  for (const t of all.filter((t) => t.type === 'color' && !omitted.has(t.type))) {
    const [, ...path] = t.path.split('.');
    const leaf = path.pop();
    if (!leaf) continue;
    let group = colours;
    for (const part of path) group = (group[part] ??= {}) as Record<string, unknown>;
    group[leaf] = `var(${tokenName(t.path, config)})`;
  }
  const { forced, system } = darkSelectors(config);
  const darkMode = [
    `@media (prefers-color-scheme: dark) { &:where(${system}) }`,
    `&:where(${forced})`,
  ];
  return [
    TAILWIND_CONFIG_HEADER,
    "/** @type {import('tailwindcss').Config} */",
    'module.exports = {',
    `  darkMode: ['variant', ${JSON.stringify(darkMode)}],`,
    `  theme: { colors: ${JSON.stringify(colours, null, 2).replaceAll('\n', '\n  ')} },`,
    '};',
    '',
  ].join('\n');
}

function tokenMap(all: readonly Token[], config: MapConfig): string {
  const tailwind = config.maps?.includes('tailwind') ?? false;
  const tokens = all.filter((t) => !omitted.has(t.type)).sort((a, b) => compare(a.path, b.path));
  const byPath = new Map(tokens.map((t) => [t.path, t]));
  // A colour named `on-<name>` is the text colour of `<name>`: it shares that entry and has none of its own
  // (the names follow the generate tool's). Any other colour has no partner and one entry.
  const partner = (t: Token): Token | undefined => {
    const parts = t.path.split('.');
    parts.push(`on-${parts.pop() ?? ''}`);
    const found = t.type === 'color' ? byPath.get(parts.join('.')) : undefined;
    return found?.type === 'color' ? found : undefined;
  };
  // Only a described colour takes its partner: an undescribed one goes to `undescribed`, which has no text key, so
  // its partner keeps an entry of its own rather than vanish.
  const partners = new Set(
    tokens.flatMap((t) => (t.description?.trim() ? (partner(t)?.path ?? []) : [])),
  );
  const entries = tokens.filter((t) => !partners.has(t.path));

  const css = (t: Token) => tokenName(t.path, config);
  const tailwindEntry = (t: Token) => {
    const variable = tailwind ? tailwindName(t.path) : undefined;
    return variable ? { tailwind: variable } : {};
  };
  const described = entries.filter((t) => t.description?.trim());
  const undescribed = entries.filter((t) => !t.description?.trim());

  const types = [...new Set(described.map((t) => t.type))].sort(
    (a, b) => Number(b === 'color') - Number(a === 'color') || compare(a, b),
  );
  const body: Record<string, unknown[]> = {};
  for (const type of types)
    body[type] = described
      .filter((t) => t.type === type)
      .map((t) => {
        const pair = partner(t);
        return {
          token: t.path,
          css: css(t),
          ...tailwindEntry(t),
          ...(pair ? { text: css(pair) } : {}),
          use: oneLine(t.description ?? ''),
        };
      });
  if (undescribed.length)
    body.undescribed = undescribed.map((t) => ({
      token: t.path,
      css: css(t),
      ...tailwindEntry(t),
      type: t.type,
    }));

  return [
    MAP_HEADER,
    "# Find the job in `use` and use the token named there. Never pick a token by how it looks, and never type a value. When no entry fits, propose a token as `design-build` says; don't borrow one made for another role. `undescribed` tokens have no job written: ask before using one.",
    yaml(body),
  ].join('\n');
}

function componentMap(componentFiles: readonly { file: string; text: string }[]): string {
  // The project tool validates the folder first, so an entry that does not parse is only skipped on the check path.
  // Read as the context tool reads an entry (catalog.ts): the front matter, then "Use it for" and "Do not use it for".
  const entries = componentFiles.flatMap(({ text }) => {
    const parsed = parseFrontMatter(text, '');
    if ('problem' in parsed) return [];
    const entry = ComponentEntry.safeParse(parsed.data);
    if (!entry.success) return [];
    const sections = readSections(parsed.body);
    return [
      {
        entry: entry.data,
        use: oneLine(sectionText(sections, 'use it for')),
        notFor: oneLine(sectionText(sections, 'do not use it for')),
      },
    ];
  });
  entries.sort((a, b) => compare(a.entry.id, b.entry.id));
  const components = entries.map(({ entry, use, notFor }) => ({
    name: entry.id,
    ...(use ? { use } : {}),
    ...(notFor ? { not_for: notFor } : {}),
    ...(entry.variants?.length ? { variants: entry.variants } : {}),
    ...(entry.states?.length ? { states: entry.states } : {}),
    ...(entry.code ? { code: entry.export ? `${entry.code}#${entry.export}` : entry.code } : {}),
  }));
  return [
    MAP_HEADER,
    components.length
      ? '# Find the job in `use`, or ask `context` by the job. If a component fits, use it and build every state it lists. If none fits, compose from these components and the tokens. Only then propose a new entry in `design/work/`. `code` is the file, then `#` and the export.'
      : '# No components yet. Compose from the tokens in the token map, then propose an entry in `design/work/`.',
    yaml({ components }),
  ].join('\n');
}
