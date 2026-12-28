// The DESIGN.md projection (ADR 0017): the design folder written in Google's
// DESIGN.md format (alpha, https://github.com/google-labs-code/design.md), at the repo root. design/ stays the one
// source of truth: the main theme's tokens go in the front matter in Google's schema, and each section is a few
// lines that link with `@`-references to the file holding the detail. Pure, like projectMaps, so the project tool
// writes it and the generated-files check compares with it.
import { stringify } from 'yaml';
import { parseFrontMatter } from './frontMatter';
import { DESIGN_FILE, DESIGN_HEADER, THEME_FILE, TOKEN_FILE } from './generatedFiles';
import { COMPONENT_MAP_FILE, TOKEN_MAP_FILE } from './projectMaps';
import { readSections, sectionText } from './sections';
import { alias, parseTokens, weights, type Token } from './tokens';
import { Brief } from '../schemas/artifact';
import { BrandNotes } from '../schemas/brandNotes';
import { ComponentEntry } from '../schemas/componentEntry';
import { DesignReasons } from '../schemas/reasons';

/** The version of Google's format that is written, and that the linter test checks against. */
const FORMAT_VERSION = 'alpha';

type Leaf = string | number;
/** A nested group of tokens, as Google's schema allows for colours, rounded and spacing. */
interface Tree {
  [name: string]: Leaf | Tree;
}
/** One typography or motion token: an object of properties, never nested. */
type Props = Record<string, string | number>;

/** The tokens in Google's schema, by group. A group with no token is empty. */
interface Groups {
  colors: Tree;
  typography: Record<string, Props>;
  rounded: Tree;
  spacing: Tree;
  motion: Record<string, Props>;
}

/** What the person wrote beside the tokens that DESIGN.md reads, as the text of each file (absent when none). */
export interface DesignMdNotes {
  brief?: string | undefined;
  guidelines?: string | undefined;
  reasons?: string | undefined;
}

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** One line of prose from a person's text: one line, no backticks (a code span could pass as an `@` reference). */
const line = (text: string): string => text.replace(/\s+/g, ' ').replaceAll('`', "'").trim();
const ref = (file: string): string => `\`@${file}\``;
const sentence = (text: string): string => {
  const one = line(text);
  return /[.!?]$/.test(one) ? one : `${one}.`;
};

/** The final value of a token, following aliases; nothing when the chain breaks or loops. */
function resolve(token: Token, byPath: ReadonlyMap<string, Token>): Token | undefined {
  let current = token;
  for (let hops = 0; hops < 20; hops++) {
    const target = alias(current.value);
    if (!target) return current;
    const next = byPath.get(target);
    if (!next) return undefined;
    current = next;
  }
  return undefined;
}

const dimension = (value: unknown): string | undefined => {
  if (!isObject(value) || typeof value.value !== 'number' || typeof value.unit !== 'string')
    return undefined;
  return ['px', 'em', 'rem'].includes(value.unit) ? `${value.value}${value.unit}` : undefined;
};

const duration = (value: unknown): string | undefined => {
  if (!isObject(value) || typeof value.value !== 'number') return undefined;
  if (value.unit === 'ms') return `${value.value}ms`;
  return value.unit === 's' ? `${Math.round(value.value * 1000)}ms` : undefined;
};

const hexByte = (n: number): string =>
  Math.round(Math.min(1, Math.max(0, n)) * 255)
    .toString(16)
    .padStart(2, '0');

/** A colour as a CSS colour string: hex for sRGB, the CSS function for any other space (Google reads both). */
function color(value: unknown): string | undefined {
  if (!isObject(value) || !Array.isArray(value.components)) return undefined;
  const components = value.components as number[];
  const alpha = typeof value.alpha === 'number' && value.alpha < 1 ? value.alpha : undefined;
  if (value.colorSpace === 'srgb') {
    const hex =
      typeof value.hex === 'string' && /^#[0-9a-f]{6}$/i.test(value.hex)
        ? value.hex.toLowerCase()
        : `#${components.slice(0, 3).map(hexByte).join('')}`;
    return alpha === undefined ? hex : `${hex}${hexByte(alpha)}`;
  }
  const parts = components.join(' ');
  return `${String(value.colorSpace)}(${parts}${alpha === undefined ? '' : ` / ${alpha}`})`;
}

/** Puts `leaf` in `tree` at the dotted `path`, making the groups on the way. */
function place(tree: Tree, path: readonly string[], leaf: Leaf): void {
  let node = tree;
  for (const key of path.slice(0, -1)) {
    const next = node[key];
    if (isObject(next)) node = next as Tree;
    else {
      const group: Tree = {};
      node[key] = group;
      node = group;
    }
  }
  node[path.at(-1) ?? ''] = leaf;
}

/**
 * The tokens in Google's schema. Colours, radii (`radius`) and spacing (`space` or `spacing`) are nested by their
 * path; a font family is a typography token of its own, and a group with a `size` is one type level (`text.sm`
 * with size, leading, weight and tracking); a `duration` token is a motion token, with the easing of the same
 * name when there is one. Every alias is followed, so a value reads the same wherever it is read.
 */
function groupsOf(tokens: readonly Token[]): Groups {
  const byPath = new Map(tokens.map((t) => [t.path, t]));
  const groups: Groups = { colors: {}, typography: {}, rounded: {}, spacing: {}, motion: {} };
  const final = (path: string): Token | undefined => {
    const token = byPath.get(path);
    return token && resolve(token, byPath);
  };
  const withoutRoot = (path: string): string[] => path.split('.').slice(1);

  for (const token of tokens) {
    const end = resolve(token, byPath);
    if (!end) continue;
    const root = token.path.split('.')[0] ?? '';
    if (end.type === 'color') {
      const value = color(end.value);
      if (value)
        place(
          groups.colors,
          root === 'color' ? withoutRoot(token.path) : token.path.split('.'),
          value,
        );
    } else if (end.type === 'fontFamily') {
      const family = (Array.isArray(end.value) ? end.value : [end.value]).join(', ');
      groups.typography[token.path.replaceAll('.', '-')] = { fontFamily: family };
    } else if (end.type === 'dimension' && root === 'radius') {
      const value = dimension(end.value);
      if (value) place(groups.rounded, withoutRoot(token.path), value);
    } else if (end.type === 'dimension' && (root === 'space' || root === 'spacing')) {
      const value = dimension(end.value);
      if (value) place(groups.spacing, withoutRoot(token.path), value);
    } else if (end.type === 'duration' && root === 'duration') {
      const name = withoutRoot(token.path);
      const value = duration(end.value);
      if (!value) continue;
      const easing = final(['ease', ...name].join('.'));
      groups.motion[name.join('-')] = {
        duration: value,
        ...(easing?.type === 'cubicBezier' && Array.isArray(easing.value)
          ? { timingFunction: `cubic-bezier(${easing.value.join(', ')})` }
          : {}),
      };
    }
  }

  // A type level is a group whose `size` is a dimension; its other tokens are named by what they set.
  for (const token of tokens) {
    if (!token.path.endsWith('.size')) continue;
    const level = token.path.slice(0, -'.size'.length);
    const size = final(token.path);
    const fontSize = size?.type === 'dimension' ? dimension(size.value) : undefined;
    if (!fontSize) continue;
    const prop = (names: readonly string[]) =>
      names.map((n) => final(`${level}.${n}`)).find((t) => t !== undefined);
    const leading = prop(['leading', 'line-height']);
    const weight = prop(['weight']);
    const tracking = prop(['tracking', 'letter-spacing']);
    const lineHeight =
      leading?.type === 'number' && typeof leading.value === 'number'
        ? leading.value
        : leading?.type === 'dimension'
          ? dimension(leading.value)
          : undefined;
    const fontWeight =
      typeof weight?.value === 'number'
        ? weight.value
        : typeof weight?.value === 'string'
          ? weights[weight.value]
          : undefined;
    const letterSpacing = tracking?.type === 'dimension' ? dimension(tracking.value) : undefined;
    groups.typography[level.replaceAll('.', '-')] = {
      fontSize,
      ...(lineHeight === undefined ? {} : { lineHeight }),
      ...(fontWeight === undefined ? {} : { fontWeight }),
      ...(letterSpacing === undefined ? {} : { letterSpacing }),
    };
  }
  return groups;
}

/** What `themed` sets that `base` does not set the same: a theme's group holds only its differences. */
function differences(base: Tree, themed: Tree): Tree {
  const out: Tree = {};
  for (const [name, value] of Object.entries(themed)) {
    const before = base[name];
    if (isObject(value) && isObject(before)) {
      const nested = differences(before as Tree, value as Tree);
      if (Object.keys(nested).length) out[name] = nested;
    } else if (JSON.stringify(value) !== JSON.stringify(before)) out[name] = value;
  }
  return out;
}

const differencesOfFlat = (
  base: Record<string, Props>,
  themed: Record<string, Props>,
): Record<string, Props> =>
  Object.fromEntries(
    Object.entries(themed).filter(
      ([name, props]) => JSON.stringify(props) !== JSON.stringify(base[name]),
    ),
  );

const size = (tree: Tree): number =>
  Object.values(tree).reduce<number>((sum, v) => sum + (isObject(v) ? size(v as Tree) : 1), 0);
const empty = (group: Tree | Record<string, Props>): boolean => Object.keys(group).length === 0;

/** The DESIGN.md of a design folder, or nothing when there are no token files (as with the CSS and the maps). */
export function projectDesignMd(
  tokenFiles: readonly { file: string; data: unknown }[],
  componentFiles: readonly { file: string; text: string }[],
  notes: DesignMdNotes,
): ReadonlyMap<string, string> {
  const mainFiles = tokenFiles.filter(({ file }) => TOKEN_FILE.test(file));
  if (!mainFiles.length) return new Map();
  const tokens = parseTokens(mainFiles).tokens;
  const main = groupsOf(tokens);

  const themes = new Map<string, { file: string; data: unknown }[]>();
  for (const file of tokenFiles) {
    const name = THEME_FILE.exec(file.file)?.[1];
    if (name) themes.set(name, [...(themes.get(name) ?? []), file]);
  }
  const themed = [...themes.entries()]
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([name, files]) => {
      const overrides = parseTokens(files, tokens).tokens;
      const merged = tokens.map((t) => overrides.find((o) => o.path === t.path) ?? t);
      return { name, groups: groupsOf(merged) };
    });

  const brief = readBrief(notes.brief);
  const brand = readBrand(notes.guidelines);
  const reasons = readDefaults(notes.reasons);
  const components = readComponents(componentFiles);

  const front: Record<string, unknown> = { version: FORMAT_VERSION };
  if (brief?.name) front.name = brief.name;
  if (brief?.job) front.description = line(brief.job);
  const reasonFor: Record<string, string> = {
    colors: 'design/ has no colour tokens',
    typography: 'design/ has no font or type-level tokens',
    rounded: 'design/ has no radius tokens',
    spacing: 'design/ has no space tokens',
    motion: 'design/ has no duration tokens',
  };
  // Google's `omitted` accepts only the six token sections, so a prose section with nothing is simply left out.
  const omittedSections = (Object.keys(reasonFor) as (keyof Groups)[]).filter((name) =>
    empty(main[name]),
  );
  if (omittedSections.length)
    front.omitted = omittedSections.map((section) => ({ section, reason: reasonFor[section] }));
  const withThemes = <K extends keyof Groups>(name: K): Groups[K] => {
    const group = { ...main[name] } as Record<string, unknown>;
    for (const theme of themed) {
      const own =
        name === 'typography' || name === 'motion'
          ? differencesOfFlat(
              main[name] as Record<string, Props>,
              theme.groups[name] as Record<string, Props>,
            )
          : differences(main[name] as Tree, theme.groups[name] as Tree);
      if (!empty(own as Tree)) group[theme.name] = own;
    }
    return group as Groups[K];
  };
  for (const name of ['colors', 'typography', 'rounded', 'spacing', 'motion'] as const)
    if (!empty(main[name])) front[name] = withThemes(name);

  const sections = prose({ main, tokens, brief, brand, reasons, components });
  return new Map([
    [
      DESIGN_FILE,
      `---\n${DESIGN_HEADER}\n${stringify(front, { lineWidth: 0 })}---\n\n${sections.join('\n\n')}\n`,
    ],
  ]);
}

function readBrief(text: string | undefined) {
  const parsed = text === undefined ? undefined : parseFrontMatter(text, 'brief');
  const brief = parsed && !('problem' in parsed) ? Brief.safeParse(parsed.data) : undefined;
  return brief?.success ? brief.data : undefined;
}

function readBrand(text: string | undefined) {
  const parsed = text === undefined ? undefined : parseFrontMatter(text, 'guidelines');
  const notes = parsed && !('problem' in parsed) ? BrandNotes.safeParse(parsed.data) : undefined;
  return notes?.success ? notes.data : undefined;
}

function readDefaults(text: string | undefined) {
  const parsed = text === undefined ? undefined : parseFrontMatter(text, 'reasons');
  const reasons =
    parsed && !('problem' in parsed) ? DesignReasons.safeParse(parsed.data) : undefined;
  return reasons?.success ? reasons.data.defaults : [];
}

/** The component entries that parse, by id, as the component map reads them. */
function readComponents(componentFiles: readonly { file: string; text: string }[]) {
  return componentFiles
    .flatMap(({ file, text }) => {
      const parsed = parseFrontMatter(text, '');
      if ('problem' in parsed) return [];
      const entry = ComponentEntry.safeParse(parsed.data);
      if (!entry.success) return [];
      const sections = readSections(parsed.body);
      return [
        {
          file,
          id: entry.data.id,
          useFor: sectionText(sections, 'use it for'),
          doNotUseFor: sectionText(sections, 'do not use it for'),
        },
      ];
    })
    .sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
}

interface ProseInput {
  main: Groups;
  tokens: readonly Token[];
  brief: ReturnType<typeof readBrief>;
  brand: ReturnType<typeof readBrand>;
  reasons: ReturnType<typeof readDefaults>;
  components: ReturnType<typeof readComponents>;
}

/** The sections, in Google's order; a section design/ has nothing for is left out. */
function prose({ main, tokens, brief, brand, reasons, components }: ProseInput): string[] {
  const described = (types: readonly string[], root?: string) =>
    tokens.filter(
      (t) =>
        types.includes(t.type) &&
        (root === undefined || t.path.split('.')[0] === root) &&
        t.description?.trim(),
    );
  const bullets = (list: readonly Token[]): string[] =>
    list.map((t) => `- **${t.path}:** ${sentence(t.description ?? '')}`);
  const out: string[] = [];

  out.push(
    [
      '## Overview',
      '',
      ...(brief
        ? [
            `${brief.name ? `${line(brief.name)}. ` : ''}${sentence(brief.job)}${brief.registers ? ` Registers: ${brief.registers.join(', ')}.` : ''} Audience and constraints: ${ref('design/brand/brief.md')}.`,
            '',
          ]
        : []),
      `The design system lives in \`design/\`, the one source of truth; this file is generated from it. Find a token by its job in ${ref(TOKEN_MAP_FILE)} and a component in ${ref(COMPONENT_MAP_FILE)}. Use a token by its job, never by how it looks, and never type a value.`,
    ].join('\n'),
  );

  if (!empty(main.colors))
    out.push(
      [
        '## Colors',
        '',
        `${size(main.colors)} colours; the values are in the front matter and the job of each is in ${ref(TOKEN_MAP_FILE)}. A colour named \`on-<name>\` is the text on \`<name>\`.`,
      ].join('\n'),
    );

  const families = described(['fontFamily']);
  if (!empty(main.typography))
    out.push(
      [
        '## Typography',
        '',
        `${Object.keys(main.typography).length} type tokens; each level's job is in ${ref(TOKEN_MAP_FILE)}.`,
        ...(families.length ? ['', ...bullets(families)] : []),
      ].join('\n'),
    );

  if (!empty(main.spacing))
    out.push(
      [
        '## Layout',
        '',
        `The space scale has ${size(main.spacing)} steps. Use a step for every gap, padding and margin; never a raw value. See ${ref(TOKEN_MAP_FILE)}.`,
      ].join('\n'),
    );

  const shadows = described(['shadow']);
  if (shadows.length) out.push(['## Elevation & Depth', '', ...bullets(shadows)].join('\n'));

  if (!empty(main.rounded)) {
    const radii = described(['dimension'], 'radius');
    out.push(
      [
        '## Shapes',
        '',
        `${size(main.rounded)} radius tokens, in ${ref(TOKEN_MAP_FILE)}.`,
        ...(radii.length ? ['', ...bullets(radii)] : []),
      ].join('\n'),
    );
  }

  if (!empty(main.motion))
    out.push(
      [
        '## Motion & Micro-interaction',
        '',
        `${Object.keys(main.motion).length} motion tokens, named by purpose, in the front matter. Honor \`prefers-reduced-motion\`.`,
      ].join('\n'),
    );

  if (brand?.voice)
    out.push(
      [
        '## Voice & Content Strategy',
        '',
        ...(brand.voice.intro ? [sentence(brand.voice.intro), ''] : []),
        ...brand.voice.lines.map(
          ({ say, not, why }) => `- Say "${line(say)}", not "${line(not)}": ${sentence(why)}`,
        ),
        '',
        `The rest of the brand's notes: ${ref('design/brand/guidelines.md')}.`,
      ].join('\n'),
    );

  if (components.length)
    out.push(
      [
        '## Components',
        '',
        `${components.length} components; the job of each is in ${ref(COMPONENT_MAP_FILE)}. Use a component that fits and build every state it lists. Entries: ${components.map(({ file }) => ref(file)).join(', ')}.`,
      ].join('\n'),
    );

  const dont = components.filter((c) => c.doNotUseFor.trim());
  if (dont.length || reasons.length)
    out.push(
      [
        "## Do's and Don'ts",
        '',
        ...(dont.length
          ? [
              `- Don't: ${dont.length} components say what they are not for, in ${ref(COMPONENT_MAP_FILE)}.`,
            ]
          : []),
        ...(reasons.length
          ? [
              `- Do: keep the ${reasons.length} named defaults, each with its reason and source, in ${ref('design/reasons.md')}.`,
            ]
          : []),
      ].join('\n'),
    );
  return out;
}
