// Reads a stylesheet's custom properties as tokens: which token path each
// name belongs to, and what its value is. Pure; sync.ts finds the declarations and writes the proposal. `tokenPath` and
// the reading of plain values are from ../prism src/logic/sync/sync.ts at e84c223.
import { observedWeight } from '@swash/design';
import { parse as parseColour } from 'culori';

export interface Declaration {
  /** The variable's name, with its two dashes. */
  prop: string;
  value: string;
  dark: boolean;
  from: string;
}

export type Reading =
  | {
      kind: 'token';
      path: string;
      /** Empty for an alias: it takes its target's type. */
      type: string;
      value: unknown;
      /** The variable an alias points at. */
      ref?: string;
      /** What a calc() came to, for the result to report: a token cannot hold the sum itself. */
      computed?: string;
    }
  /** Another name for a token its own declaration already gives, such as shadcn's `--color-card: var(--card)`. */
  | { kind: 'same' }
  | { kind: 'skip'; reason: string };

const NUMBER = String.raw`(?:\d+\.?\d*|\.\d+)`;
const STEPS = new Set(['xs', 'sm', 'md', 'lg', 'xl', '2xl', '3xl']);
/** The groups whose tokens are lengths, where CSS lets a zero go without its unit. */
const LENGTH_GROUPS = new Set(['radius', 'spacing', 'space', 'text', 'dimension']);
const ROOT_FONT_PX = 16;

/**
 * shadcn's color names of more than one word, its older ones included (`destructive-foreground`,
 * `sidebar-background`). The shadcn map reads each from `color.<name>`, so the name stays whole. Its one-word names
 * need no list: any one-word variable goes by its value.
 */
const SHADCN_COLOUR =
  /^(?:(?:card|popover|primary|secondary|muted|accent|destructive|sidebar|sidebar-primary|sidebar-accent)-foreground|sidebar-(?:background|primary|accent|border|ring)|chart-\d+)$/;

/** Tailwind v4's companions of a text size, and the token beside `size` each one is in a type scale. */
const TEXT_COMPANION = /^--text-(.+)--(line-height|letter-spacing|font-weight)$/;
const COMPANION_TOKENS: Record<string, string> = {
  'line-height': 'leading',
  'letter-spacing': 'tracking',
  'font-weight': 'weight',
};

const COLOUR_SPACES: Record<string, { space: string; keys: string[]; percent?: string[] }> = {
  rgb: { space: 'srgb', keys: ['r', 'g', 'b'] },
  oklch: { space: 'oklch', keys: ['l', 'c', 'h'] },
  oklab: { space: 'oklab', keys: ['l', 'a', 'b'] },
  // culori holds these percentages as 0 to 1; a token, like CSS, holds them as 0 to 100.
  hsl: { space: 'hsl', keys: ['h', 's', 'l'], percent: ['s', 'l'] },
  hwb: { space: 'hwb', keys: ['h', 'w', 'b'], percent: ['w', 'b'] },
  lab: { space: 'lab', keys: ['l', 'a', 'b'] },
  lch: { space: 'lch', keys: ['l', 'c', 'h'] },
  p3: { space: 'display-p3', keys: ['r', 'g', 'b'] },
  lrgb: { space: 'srgb-linear', keys: ['r', 'g', 'b'] },
};

/** Drops the noise binary arithmetic leaves (0.07 x 100 is 7.000000000000001), and nothing a person wrote. */
const tidy = (n: number): number => Number(n.toPrecision(12));

function tokenPath(name: string): string | undefined {
  const parts = name.replace(/^--/, '').split('-');
  if (parts.length < 2 || parts.some((x) => !x)) return undefined;
  const result = [parts[0] ?? '', parts[1] ?? ''];
  for (const part of parts.slice(2)) {
    if (/^\d+$/.test(part) || STEPS.has(part)) result.push(part);
    else result[result.length - 1] = `${result[result.length - 1] ?? ''}-${part}`;
  }
  return result.join('.');
}

/** The variable a value only points at. Older shadcn themes wrap theirs: `hsl(var(--primary))`. */
function reference(value: string): string | undefined {
  const match =
    /^(?:var\(\s*(--[\w-]+)\s*\)|hsla?\(\s*var\(\s*(--[\w-]+)\s*\)\s*\))$/.exec(value) ?? undefined;
  return match?.[1] ?? match?.[2];
}

function colour(value: string): { type: string; value: unknown } | undefined {
  // culori reads hex digits with no # as a color, so `12` and `fade` would come in as one; CSS needs the #.
  if (/^[\da-f.-]+$/i.test(value)) return undefined;
  // Older shadcn themes hold the inside of an hsl(): `24 95% 50%`, or `24 95% 50% / 0.5`.
  const triplet = new RegExp(
    `^-?${NUMBER}(?:deg)?\\s+${NUMBER}%\\s+${NUMBER}%(?:\\s*/\\s*${NUMBER}%?)?$`,
  ).test(value);
  const parsed = parseColour(triplet ? `hsl(${value})` : value) as unknown as
    Record<string, number | string | undefined> | undefined;
  const known = parsed && COLOUR_SPACES[String(parsed.mode)];
  if (!known) return undefined;
  return {
    type: 'color',
    value: {
      colorSpace: known.space,
      components: known.keys.map((key) => {
        const component = parsed[key];
        if (component === undefined) return 'none';
        return known.percent?.includes(key) ? tidy(Number(component) * 100) : component;
      }),
      ...(parsed.alpha === undefined ? {} : { alpha: parsed.alpha }),
    },
  };
}

/** A value that stands on its own, as a token of the type it has; `group` settles the ones CSS leaves open. */
function literalToken(value: string, group: string): { type: string; value: unknown } | undefined {
  const dimension = new RegExp(`^(-?${NUMBER})(px|rem)$`).exec(value);
  if (dimension)
    return { type: 'dimension', value: { value: Number(dimension[1]), unit: dimension[2] } };
  if (new RegExp(`^-?${NUMBER}$`).test(value)) {
    const number = Number(value);
    if (group === 'weight' || group === 'font-weight')
      return observedWeight(number) ? { type: 'fontWeight', value: number } : undefined;
    if (number === 0 && LENGTH_GROUPS.has(group))
      return { type: 'dimension', value: { value: 0, unit: 'px' } };
    return { type: 'number', value: number };
  }
  const found = colour(value);
  if (found) return found;
  if (group === 'font' && /^[\w\s,'"-]+$/.test(value))
    return {
      type: 'fontFamily',
      value: value.split(',').map((x) => x.trim().replace(/^['"]|['"]$/g, '')),
    };
  return undefined;
}

/** Why a value is not one a token can hold, naming what stands in the way. */
function skipReason(prop: string, value: string): string {
  if (prop.endsWith('*')) return "clears Tailwind's defaults for these names; it holds no value";
  const unit = new RegExp(`^-?${NUMBER}([a-z]+|%)$`).exec(value)?.[1];
  if (unit === 'ms' || unit === 's')
    return `is a time in ${unit}; sync reads colors, lengths and numbers`;
  if (unit) return `is in ${unit}; tokens take px or rem`;
  const space = /^color\(\s*([\w-]+)/.exec(value)?.[1];
  if (space) return `is in the color space ${space}, which a token cannot hold`;
  const name = /^([\w-]+)\(/.exec(value)?.[1];
  if (name) return `uses ${name}(), which sync cannot turn into one value`;
  return 'is not a color, a px or rem length, a number, a font weight, or a font family in a --font- name';
}

/** A number, or a length kept as its px and rem parts until the sum is done. */
type Amount = { number: number } | { px: number; rem: number };
class CalcProblem extends Error {}

/**
 * Works out a calc() of px and rem lengths, numbers and other variables, such as shadcn's
 * `calc(var(--radius) * 0.6)`. Throws a CalcProblem saying what it could not work out.
 */
function calculate(text: string, amountOf: (prop: string) => Amount): Amount {
  const parts =
    text.match(/var\(\s*--[\w-]+\s*\)|calc\(|[\d.]+(?:[a-z]+|%)?|[a-z][\w-]*\(?|[-+*/()]|[^\s]/g) ??
    [];
  let at = 0;
  const scale = (a: Amount, by: number): Amount =>
    'number' in a ? { number: a.number * by } : { px: a.px * by, rem: a.rem * by };
  const add = (a: Amount, b: Amount): Amount => {
    if ('number' in a && 'number' in b) return { number: a.number + b.number };
    if ('number' in a || 'number' in b)
      throw new CalcProblem('adds a number to a length in calc()');
    return { px: a.px + b.px, rem: a.rem + b.rem };
  };
  const atom = (): Amount => {
    const part = parts[at++] ?? '';
    if (part === '-') return scale(atom(), -1);
    if (part === '(' || part === 'calc(') {
      const inner = sum();
      if (parts[at++] !== ')') throw new CalcProblem('has a calc() that does not close');
      return inner;
    }
    const variable = /^var\(\s*(--[\w-]+)/.exec(part)?.[1];
    if (variable) return amountOf(variable);
    const [, number, unit] = new RegExp(`^(${NUMBER})([a-z]+|%)?$`).exec(part) ?? [];
    if (number === undefined) {
      const name = part.endsWith('(') ? `${part})` : part || 'nothing';
      throw new CalcProblem(`uses ${name} in calc(), which sync cannot work out`);
    }
    if (!unit) return { number: Number(number) };
    if (unit === 'px') return { px: Number(number), rem: 0 };
    if (unit === 'rem') return { px: 0, rem: Number(number) };
    throw new CalcProblem(`uses ${unit} in calc(); tokens take px or rem`);
  };
  const product = (): Amount => {
    let left = atom();
    while (parts[at] === '*' || parts[at] === '/') {
      const operator = parts[at++];
      const right = atom();
      if (operator === '/') {
        if (!('number' in right) || right.number === 0)
          throw new CalcProblem('divides by something other than a number in calc()');
        left = scale(left, 1 / right.number);
      } else if ('number' in right) left = scale(left, right.number);
      else if ('number' in left) left = scale(right, left.number);
      else throw new CalcProblem('multiplies two lengths in calc()');
    }
    return left;
  };
  const sum = (): Amount => {
    let left = product();
    while (parts[at] === '+' || parts[at] === '-') {
      const sign = parts[at++] === '-' ? -1 : 1;
      left = add(left, scale(product(), sign));
    }
    return left;
  };
  const result = sum();
  if (at < parts.length) throw new CalcProblem(`uses ${parts[at]} in calc()`);
  return result;
}

/** The value as CSS text, and whether it took a root font size to add px to rem. */
function amountText(amount: Amount): { text: string; mixed: boolean } {
  if ('number' in amount) return { text: String(tidy(amount.number)), mixed: false };
  if (!amount.rem) return { text: `${tidy(amount.px)}px`, mixed: false };
  return {
    text: `${tidy(amount.rem + amount.px / ROOT_FONT_PX)}rem`,
    mixed: amount.px !== 0,
  };
}

/** A reader for these declarations: a name's path can depend on its value and on how the other names use it. */
export function variableReader(declarations: readonly Declaration[]) {
  const main = new Map<string, string>();
  const dark = new Map<string, string>();
  /** The names a theme maps to a Tailwind color of the same name: `--color-code: var(--code)`. */
  const themedColours = new Set<string>();
  const sizesWithCompanions = new Set<string>();
  for (const { prop, value, dark: isDark } of declarations) {
    const ref = reference(value);
    const values = isDark ? dark : main;
    // `--font-sans: var(--font-sans)` says nothing about the value, so it never stands for one.
    if (ref !== prop && !values.has(prop)) values.set(prop, value);
    if (ref && prop === `--color-${ref.slice(2)}`) themedColours.add(ref.slice(2));
    const step = TEXT_COMPANION.exec(prop)?.[1];
    if (step && tokenPath(`--text-${step}`)) sizesWithCompanions.add(`--text-${step}`);
  }
  const declared = (prop: string, inDark: boolean): string | undefined =>
    inDark ? (dark.get(prop) ?? main.get(prop)) : (main.get(prop) ?? dark.get(prop));
  /** The value at the end of a chain of aliases. */
  const literal = (prop: string): string | undefined => {
    const seen = new Set<string>();
    let value = declared(prop, false);
    for (
      let ref = value && reference(value);
      ref && !seen.has(ref);
      ref = value && reference(value)
    ) {
      seen.add(ref);
      value = declared(ref, false);
    }
    return value;
  };
  const colourPath = (name: string): string | undefined => {
    if (SHADCN_COLOUR.test(name) || !name.includes('-')) return `color.${name}`;
    const path = tokenPath(`--color-${name}`);
    // A token cannot also be a group, so beside a `--primary` the scale's `--color-primary-500` is `primary-500`, not
    // `primary.500`. The CSS and Tailwind names come out the same either way.
    const parts = path?.split('.').slice(1) ?? [];
    const besideItsOwnColour = parts.some((_, i) => {
      const group = parts.slice(0, i).join('-');
      return group !== '' && pathOf(`--${group}`) === `color.${group}`;
    });
    return besideItsOwnColour ? `color.${name}` : path;
  };

  const pathOf = (prop: string): string | undefined => {
    const name = prop.slice(2);
    if (name.startsWith('color-')) return colourPath(name.slice('color-'.length));
    const companion = TEXT_COMPANION.exec(prop);
    if (companion) {
      const step = tokenPath(`--text-${companion[1]}`);
      return step && `${step}.${COMPANION_TOKENS[companion[2] ?? '']}`;
    }
    if (sizesWithCompanions.has(prop)) return `${tokenPath(prop)}.size`;
    const oneWord = !name.includes('-');
    const value = literal(prop) ?? '';
    if ((oneWord || SHADCN_COLOUR.test(name) || themedColours.has(name)) && colour(value))
      return colourPath(name);
    if (!oneWord) return tokenPath(prop);
    // The shadcn map reads `--radius` from here, and Tailwind's steps sit beside it.
    if (name === 'radius') return 'radius.base';
    const type = value.startsWith('calc(') ? 'dimension' : literalToken(value, '')?.type;
    return type === 'dimension' || type === 'number' ? `${type}.${name}` : undefined;
  };

  // Kept, so a chain of variables that each use the last one twice is not worked out again at every step.
  const amounts = { light: new Map<string, Amount>(), dark: new Map<string, Amount>() };
  const amountOf =
    (inDark: boolean, seen: readonly string[]) =>
    (prop: string): Amount => {
      const cache = inDark ? amounts.dark : amounts.light;
      const cached = cache.get(prop);
      if (cached) return cached;
      const value = declared(prop, inDark);
      if (value === undefined) throw new CalcProblem(`${prop} was not observed`);
      if (seen.includes(prop)) throw new CalcProblem(`${prop} refers to itself`);
      const next = amountOf(inDark, [...seen, prop]);
      const ref = reference(value);
      const amount = ref ? next(ref) : calculate(value, next);
      cache.set(prop, amount);
      return amount;
    };

  return {
    read({ prop, value, dark: inDark }: Declaration): Reading {
      const path = pathOf(prop);
      const ref = reference(value);
      if (ref) {
        if (ref === prop)
          return main.has(prop) || dark.has(prop)
            ? { kind: 'same' }
            : {
                kind: 'skip',
                reason: 'is set outside the scanned stylesheets; here it only names itself',
              };
        if (declared(ref, inDark) === undefined)
          return { kind: 'skip', reason: `${ref} was not observed` };
        const target = pathOf(ref);
        if (!target) return { kind: 'skip', reason: `points at ${ref}, which could not be read` };
        if (!path)
          return {
            kind: 'skip',
            reason: `has a one-word name and points at ${ref}, which is not a color, a length or a number, so no group fits it`,
          };
        if (target === path) return { kind: 'same' };
        return { kind: 'token', path, type: '', value: `{${target}}`, ref };
      }
      let computed: { text: string; mixed: boolean } | undefined;
      if (value.startsWith('calc('))
        try {
          computed = amountText(calculate(value, amountOf(inDark, [prop])));
        } catch (error) {
          if (!(error instanceof CalcProblem)) throw error;
          return { kind: 'skip', reason: error.message };
        }
      const group =
        prop.startsWith('--font-weight-') || prop.endsWith('--font-weight')
          ? 'font-weight'
          : (path?.split('.')[0] ?? '');
      const token = prop.endsWith('*') ? undefined : literalToken(computed?.text ?? value, group);
      if (!path || !token) return { kind: 'skip', reason: skipReason(prop, value) };
      return {
        kind: 'token',
        path,
        ...token,
        ...(computed && {
          computed: `${computed.text}${computed.mixed ? `, taking 1rem as ${ROOT_FONT_PX}px` : ''}`,
        }),
      };
    },
  };
}
