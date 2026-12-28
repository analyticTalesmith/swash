// From ../prism src/data/literals.ts at e84c223.
import { colorsNamed, converter, parse } from 'culori';
import { weights } from './tokens';
const rgb = converter('rgb');
const lab = converter('oklab');
const CHANNEL = 255;
export interface Part {
  text: string;
  offset: number;
}
export function visibleValue(value: string): string {
  return value.replace(
    /\/\*[\s\S]*?(?:\*\/|$)|"(?:\\[\s\S]|[^"\\])*(?:"|$)|'(?:\\[\s\S]|[^'\\])*(?:'|$)/g,
    (part) => ' '.repeat(part.length),
  );
}
export function parts(value: string): Part[] {
  const result: Part[] = [];
  const re = /#[\da-fA-F]+\b|[a-zA-Z][\w-]*|-?(?:\d*\.)?\d+(?:px|rem)?(?![\w%.])/gi;
  let cursor = 0;
  const visible = visibleValue(value);
  while (cursor < value.length) {
    re.lastIndex = cursor;
    const match = re.exec(visible);
    if (!match) break;
    if (match.index !== cursor) {
      cursor++;
      continue;
    }
    let text = match[0];
    cursor = re.lastIndex;
    if (value[cursor] === '(' && /^[a-z]/i.test(text)) {
      let depth = 1;
      cursor++;
      while (cursor < value.length && depth > 0) {
        if (value[cursor] === '(') depth++;
        if (value[cursor] === ')') depth--;
        cursor++;
      }
      text = value.slice(match.index, cursor);
      if (!/^(rgb|rgba|hsl|hsla|hwb|lab|lch|oklab|oklch|color)\(/i.test(text)) continue;
    }
    result.push({ text, offset: match.index });
  }
  return result;
}
export function colour(value: string): { key: string; coords: number[] } | undefined {
  if (/^(transparent|currentcolor|inherit|auto)$/i.test(value)) return undefined;
  if (
    !value.startsWith('#') &&
    !/^(?:rgb|rgba|hsl|hsla|hwb|lab|lch|oklab|oklch|color)\(/i.test(value) &&
    !Object.hasOwn(colorsNamed, value.toLowerCase())
  )
    return undefined;
  const parsed = parse(value);
  if (!parsed) return undefined;
  const c = rgb(parsed);
  const l = lab(parsed);
  const channel = (x: number) => Math.round(Math.max(0, Math.min(1, x)) * CHANNEL);
  return {
    key: [channel(c.r), channel(c.g), channel(c.b), channel(c.alpha ?? 1)].join(','),
    coords: [l.l, l.a, l.b],
  };
}
export function length(value: string, root: number): number | undefined {
  const m = /^(-?(?:\d*\.)?\d+)(px|rem)$/i.exec(value);
  if (!m || Number(m[1]) === 0) return undefined;
  return Number(m[1]) * (m[2]?.toLowerCase() === 'rem' ? root : 1);
}
export function number(value: string): number | undefined {
  if (/^(normal|bold)$/i.test(value)) return weights[value.toLowerCase()];
  return /^-?(?:\d*\.)?\d+$/.test(value) && Number(value) !== 0 ? Number(value) : undefined;
}
export const spacingPrefixes = new Set([
  'p',
  'px',
  'py',
  'pt',
  'pr',
  'pb',
  'pl',
  'ps',
  'pe',
  'm',
  'mx',
  'my',
  'mt',
  'mr',
  'mb',
  'ml',
  'ms',
  'me',
  'gap',
  'gap-x',
  'gap-y',
  'space-x',
  'space-y',
]);
export function distance(a: readonly number[], b: readonly number[]): number {
  return a.reduce((sum, n, i) => sum + (n - (b[i] ?? 0)) ** 2, 0);
}
export const NEAREST_COUNT = 2;
export function colourHex(key: string): string {
  const channels = key.split(',').map(Number);
  if (channels.at(-1) === CHANNEL) channels.pop();
  return '#' + channels.map((channel) => channel.toString(16).padStart(2, '0')).join('');
}

export function editDistance(a: string, b: string): number {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 0; i < a.length; i++) {
    const char = a[i];
    const next = [i + 1];
    for (let j = 0; j < b.length; j++)
      next.push(
        Math.min(
          (row[j + 1] ?? 0) + 1,
          (next[j] ?? 0) + 1,
          (row[j] ?? 0) + (char === b[j] ? 0 : 1),
        ),
      );
    row = next;
  }
  return row[b.length] ?? 0;
}
