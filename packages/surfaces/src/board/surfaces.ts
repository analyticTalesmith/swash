// From ../prism src/logic/board/surfaces.ts at e84c223.
import { compareText, type Token } from '@swash/design';

/** Level words from lowest to highest; NUMBER marks where numbered levels sit, and BASE the plain surface. */
const NUMBER = '#';
const BASE = '';
const ORDER: readonly (readonly string[])[] = [
  ['sunken', 'inset'],
  ['lowest'],
  ['low'],
  [BASE, 'base', 'default'],
  [NUMBER],
  ['raised', 'card', 'panel'],
  ['high'],
  ['highest'],
  ['elevated'],
  ['overlay'],
];
const OWN_NAMES = new Set(['card', 'panel', 'raised', 'elevated', 'overlay', 'sunken']);
const group = (word: string) => ORDER.findIndex((words) => words.includes(word));

interface Level {
  token: Token;
  group: number;
  number: number;
}

/** Where a token stands among the surface levels, or undefined when it is not one. */
function level(token: Token): Level | undefined {
  const name = token.type === 'color' ? /^color\.(.+)$/.exec(token.path)?.[1] : undefined;
  if (!name) return undefined;
  if (OWN_NAMES.has(name)) return { token, group: group(name), number: 0 };
  const word = /^surface(?:[.-](.+))?$/.exec(name);
  if (!word) return undefined;
  const suffix = word[1] ?? BASE;
  if (/^\d+$/.test(suffix)) return { token, group: group(NUMBER), number: Number(suffix) };
  const at = group(suffix);
  return at < 0 ? undefined : { token, group: at, number: 0 };
}

/** The surface levels, from lowest to highest. */
function ranked(tokens: readonly Token[]): Level[] {
  return tokens
    .flatMap((t) => level(t) ?? [])
    .sort(
      (a, b) => a.group - b.group || a.number - b.number || compareText(a.token.path, b.token.path),
    );
}

/** The colour tokens named for a layer, from lowest to highest (board.md, Surfaces). */
export function surfaceLevels(tokens: readonly Token[]): Token[] {
  return ranked(tokens).map((l) => l.token);
}

/** The project's surface: the bare color.surface, else the base level, else the lowest number, else the first level. */
export function projectSurface(tokens: readonly Token[]): Token | undefined {
  const levels = ranked(tokens);
  return (
    levels.find((l) => l.token.path === 'color.surface') ??
    levels.find((l) => l.group === group(BASE)) ??
    levels.find((l) => l.group === group(NUMBER)) ??
    levels[0]
  )?.token;
}

/** The levels with the ground standing among them: below it the sunken, inset, lowest and low levels, above it the rest. */
export function surfaceStack(tokens: readonly Token[], ground: Token | undefined): Token[] {
  const levels = ranked(tokens);
  const below = (l: Level) => l.group < group(BASE);
  return [
    ...levels.filter(below).map((l) => l.token),
    ...(ground ? [ground] : []),
    ...levels.filter((l) => !below(l)).map((l) => l.token),
  ];
}
