// From ../prism src/logic/checks/offSystem.ts at e84c223.
import {
  colour,
  colourHex,
  distance,
  length,
  NEAREST_COUNT,
  number,
  parts,
  spacingPrefixes,
} from '@swash/design';
import { position, type Source } from '../data/sourceCss';
import { resolveTokenValue, tokenReferences, type Token } from '@swash/design';
import type { Finding } from '../schemas/finding';
import { spacingParams, typeParams } from '@swash/design';
import type { SwashJson } from '@swash/design';
import type { Rule } from '@swash/design';
import { tokenName, tokenValue } from '@swash/design';
import { DEFAULT_ROOT_PX } from '../rootSize';

type Role = 'colour' | 'spacing' | 'size' | 'leading' | 'weight' | 'family';
type Value = string | number | { key: string; coords: number[] };
function family(text: string): string {
  return (text.split(',')[0] ?? '')
    .trim()
    .replace(/^["']|["']$/g, '')
    .toLowerCase();
}
function valueFor(role: Role, text: string): Value | undefined {
  if (role === 'colour') return colour(text);
  if (role === 'spacing' || role === 'size') {
    const n = length(text, DEFAULT_ROOT_PX);
    return n === undefined ? undefined : Math.abs(n);
  }
  if (role === 'family')
    return /^(?:var\(|inherit$|initial$|unset$|revert$)/i.test(text.trim())
      ? undefined
      : family(text);
  if (role === 'leading' && /^(normal|bold)$/i.test(text)) return undefined;
  return number(text);
}
/** What a colour property paints, which decides the role of token that fits it. */
type Use = 'text' | 'background' | 'border';
const USE_WORDS: Record<Use, readonly string[]> = {
  text: ['ink', 'text', 'fg', 'foreground', 'on'],
  background: ['surface', 'background', 'bg', 'ground', 'canvas', 'page', 'card', 'backdrop'],
  border: ['border', 'edge', 'outline', 'divider', 'ring', 'stroke'],
};
/**
 * Words that give a colour a meaning of its own, by the meaning they share: a value near one is not a reason to
 * borrow that meaning.
 */
const MEANINGS: Record<string, string> = {
  danger: 'danger',
  error: 'danger',
  critical: 'danger',
  destructive: 'danger',
  negative: 'danger',
  warning: 'warning',
  warn: 'warning',
  caution: 'warning',
  success: 'success',
  positive: 'success',
  info: 'info',
};
/** Words that make a colour the brand's. */
const BRAND = new Set(['brand', 'primary', 'accent']);
function useOfProperty(property: string): Use | undefined {
  if (
    /^(?:color|caret-color|-webkit-text-fill-color|text-decoration-color|text-emphasis-color)$/.test(
      property,
    )
  )
    return 'text';
  if (property.startsWith('background')) return 'background';
  if (property.startsWith('border') || property.startsWith('outline')) return 'border';
  return undefined;
}
function paintedBy(prefix: string): Job | undefined {
  if (prefix === 'text') return { kind: 'paints', use: 'text' };
  if (prefix === 'bg') return { kind: 'paints', use: 'background' };
  if (/^(?:border|outline|ring|divide)(?:-|$)/.test(prefix))
    return { kind: 'paints', use: 'border' };
  return undefined;
}
/**
 * A token's role, read from the words of its path (projects choose the names, so a name with none of the
 * words has no role and is ranked by value alone). "on" (as in on-danger) is text set on that colour; otherwise
 * the leaf word decides, so color.surface.text is text.
 */
function roleOf(path: string): { use?: Use; meaning?: string; brand?: true } {
  const words = path.toLowerCase().split(/[.\-_]/);
  const meaning = words.map((word) => MEANINGS[word]).find((m) => m !== undefined);
  const brand = words.some((word) => BRAND.has(word));
  const use = words.includes('on')
    ? 'text'
    : words
        .toReversed()
        .map((word) => (Object.keys(USE_WORDS) as Use[]).find((u) => USE_WORDS[u].includes(word)))
        .find((u) => u !== undefined);
  return { ...(use ? { use } : {}), ...(meaning ? { meaning } : {}), ...(brand ? { brand } : {}) };
}
function describeRole(path: string): string {
  const { use, meaning, brand } = roleOf(path);
  return [meaning ?? (brand ? 'brand' : undefined), use].filter(Boolean).join(' ');
}
/**
 * What a colour is for where it is written. A property states what it paints (text, background, border); a
 * custom property states its job in its own name (`--surface`, `--color-brand-500`, `--error-text`), and only a
 * token of that job is suggested for it: a brand or plain variable never gets a status colour, whatever its value.
 */
type Job =
  | { kind: 'paints'; use: Use }
  | { kind: 'variable'; name: string; use?: Use; meaning?: string; brand?: true };
function jobOf(property: string): Job | undefined {
  if (!property.startsWith('--')) {
    const use = useOfProperty(property);
    return use ? { kind: 'paints', use } : undefined;
  }
  const name = property.replace(/^-+/, '');
  // A shadow or gradient variable holds a colour among other values, and its name says nothing about the colour's
  // job (`--card-shadow` is not a card's background): it is ranked by value, as `box-shadow` is.
  if (/(?:^|[-_])(?:shadow|gradient)(?:$|[-_])/i.test(name)) return undefined;
  return { kind: 'variable', name: property, ...roleOf(name) };
}
/**
 * The theme a declaration sits in: under a `data-theme` selector, a `prefers-color-scheme` query or a `.dark`
 * class (shadcn's switch); undefined when it sits in none, and then every theme's values are candidates.
 */
function themeOf(context: readonly string[]): string | undefined {
  for (const entry of context) {
    const forced = /\[data-theme\s*=\s*["']?([\w-]+)["']?\s*\]/.exec(entry);
    if (forced) return forced[1];
    const scheme = /^@media\b.*prefers-color-scheme\s*:\s*([\w-]+)/i.exec(entry);
    if (scheme) return scheme[1]?.toLowerCase();
    if (/\.dark(?![\w-])/.test(entry)) return 'dark';
  }
  return undefined;
}
function key(value: Value): string {
  return typeof value === 'object' ? value.key : String(value);
}
export function runOffSystem(
  source: Source,
  file: string,
  rule: Rule,
  id: string,
  tokens: readonly Token[],
  config: SwashJson,
  themes: readonly { name: string; tokens: readonly Token[] }[] = [],
): Finding[] {
  const findings: Finding[] = [];
  const spacing = spacingParams.safeParse(rule.record.params);
  const typeResult = typeParams.safeParse(rule.record.params);
  const params = {
    ...(spacing.success ? spacing.data : {}),
    ...(typeResult.success ? typeResult.data : {}),
  };
  const report = (
    role: Role,
    observed: string,
    raw: string,
    offset: number,
    numeric: boolean,
    arbitrary: boolean,
    stated?: Job,
    theme?: string,
  ): void => {
    const job = role === 'colour' ? stated : undefined;
    const use = job?.use;
    const value = valueFor(role, raw);
    if (value === undefined) return;
    const type =
      role === 'colour'
        ? 'color'
        : role === 'spacing' || role === 'size'
          ? 'dimension'
          : role === 'leading'
            ? 'number'
            : role === 'weight'
              ? 'fontWeight'
              : 'fontFamily';
    const groups =
      role === 'spacing'
        ? params.groups
        : role === 'size'
          ? params.sizeGroups
          : role === 'leading'
            ? params.lineHeightGroups
            : undefined;
    const inTheme =
      theme === (config.theme ?? 'light')
        ? tokens
        : themes.find((entry) => entry.name === theme)?.tokens;
    const sets =
      role !== 'colour' ? [tokens] : inTheme ? [inTheme] : [tokens, ...themes.map((t) => t.tokens)];
    const candidates = sets.flatMap((set) =>
      set
        .filter((t) => t.type === type && (!groups || groups.includes(t.path.split('.')[0] ?? '')))
        .map((token) => {
          const rendered = tokenValue(token.type, resolveTokenValue(token, set), config);
          return {
            token,
            set,
            rendered,
            value: rendered === null ? undefined : valueFor(role, rendered),
          };
        })
        .filter(
          (
            entry,
          ): entry is { token: Token; set: readonly Token[]; rendered: string; value: Value } =>
            entry.value !== undefined && entry.rendered !== null,
        ),
    );
    if (!candidates.length) return;
    const preferred = (items: typeof candidates) =>
      items
        .filter(
          (item) =>
            !items.some(
              (other) => other !== item && tokenReferences(other.token, item.token.path, other.set),
            ),
        )
        .sort((a, b) => (a.token.path < b.token.path ? -1 : a.token.path > b.token.path ? 1 : 0));
    const variable = job?.kind === 'variable' ? job : undefined;
    const at = { file, ...position(source.text, offset) };
    const note = (message: string, tokens: string[] = []): void => {
      findings.push({
        ruleId: rule.record.id,
        tier: rule.record.tier,
        layer: rule.layer,
        detector: id,
        location: at,
        observed,
        message,
        ...(tokens.length ? { tokens } : {}),
      });
    };
    const sameValue = candidates.filter((entry) => key(entry.value) === key(value));
    // A token's own variable written by hand: any fix would make it refer to itself, so the finding says where
    // the variable belongs, whether the copy still holds the token's value or has drifted from it.
    const owns = variable
      ? candidates.filter((entry) => tokenName(entry.token.path, config) === variable.name)
      : [];
    const own = owns.find((entry) => key(entry.value) === key(value));
    if (own)
      return note(
        `sets ${own.token.path}'s own variable to its value by hand: let the CSS projected in design/css set it`,
        [own.token.path],
      );
    const drifted =
      typeof value === 'object'
        ? owns.sort(
            (a, b) =>
              distance((a.value as { coords: number[] }).coords, value.coords) -
              distance((b.value as { coords: number[] }).coords, value.coords),
          )[0]
        : undefined;
    if (drifted && typeof drifted.value === 'object') {
      const token = `${drifted.token.path} (${colourHex(drifted.value.key)})`;
      return note(
        `is a drifted hand copy of the own variable of ${token}: let the CSS projected in design/css set it`,
        [token],
      );
    }
    // Among tokens of one value, the one the variable is named after (`--on-info` and color.on-info).
    const named = (entry: (typeof candidates)[number]) =>
      !!variable && tokenName(entry.token.path, config).endsWith(variable.name.replace(/^-+/, '-'));
    // A name with no job word (shadcn's `--secondary`, a palette's `--teal-600`) is suggested only the token it
    // is named after, at its value; otherwise nothing, since any other token would be a guess.
    const jobless = !!variable && !variable.use && !variable.meaning && !variable.brand;
    if (jobless && !sameValue.some(named))
      return note(
        `names no job (surface or background, ink or text, border, brand, or a status such as danger), so no token is suggested; if it has one, use a token of that job`,
      );
    const fits = (entry: (typeof candidates)[number]) => {
      const found = roleOf(entry.token.path);
      if (!variable) return found.use === undefined || found.use === use;
      if (jobless) return named(entry);
      // A token whose name gives no use fits any stated use; a variable that states none (a brand fill) takes
      // only such tokens, never an on- or -text shade. Brand and meaning match both ways: a plain variable gets
      // neither the brand's colours nor a status colour.
      return (
        (variable.use
          ? found.use === undefined || found.use === variable.use
          : found.use === undefined) &&
        !!variable.brand === !!found.brand &&
        found.meaning === variable.meaning
      );
    };
    // Near is not the same: a token that carries a meaning (danger, success) is suggested for a painted property
    // only at its exact value. A variable's name has already settled its meaning.
    const plain = (entry: (typeof candidates)[number]) =>
      fits(entry) && (!!variable || roleOf(entry.token.path).meaning === undefined);
    const fitting = job ? sameValue.filter(fits) : sameValue;
    const equal = preferred(fitting.some(named) ? fitting.filter(named) : fitting).filter(
      (entry, index, all) =>
        all.findIndex((other) => other.token.path === entry.token.path) === index,
    );
    // Role first, then distance: the tokens that fit are suggested when one is among the nearest by value. When
    // none is, the closest token has another role or a meaning: say so, and name it without telling the developer
    // to use it.
    const byDistance =
      job?.kind === 'paints' && typeof value === 'object' && !equal.length
        ? [...candidates].sort(
            (a, b) =>
              distance((a.value as { coords: number[] }).coords, value.coords) -
              distance((b.value as { coords: number[] }).coords, value.coords),
          )
        : [];
    const near = [...new Set(byDistance.map((c) => key(c.value)))].slice(0, NEAREST_COUNT);
    const closest = byDistance.some((c) => near.includes(key(c.value)) && plain(c))
      ? undefined
      : byDistance[0];
    let chosen = equal;
    let unplaced = false;
    if (closest) chosen = [];
    else if (!chosen.length) {
      const ranked = job ? candidates.filter(plain) : candidates;
      const distinct = [...new Set(ranked.map((c) => key(c.value)))];
      let nearest: string[];
      if (typeof value === 'number') {
        const nums = distinct.map(Number);
        const below = nums.filter((n) => n < value).sort((a, b) => b - a)[0];
        const above = nums.filter((n) => n > value).sort((a, b) => a - b)[0];
        nearest = [below, above].filter((n): n is number => n !== undefined).map(String);
      } else if (typeof value === 'object') {
        nearest = distinct
          .sort((a, b) => {
            const colourDistance = (k: string) => {
              const v = ranked.find((c) => key(c.value) === k)?.value as { coords: number[] };
              return distance(v.coords, value.coords);
            };
            return colourDistance(a) - colourDistance(b);
          })
          .slice(0, NEAREST_COUNT);
      } else
        nearest = [...ranked]
          .sort((a, b) => (a.token.path < b.token.path ? -1 : a.token.path > b.token.path ? 1 : 0))
          .map((c) => key(c.value))
          .filter((v, i, all) => all.indexOf(v) === i)
          .slice(0, NEAREST_COUNT);
      chosen = preferred(ranked.filter((c) => nearest.includes(key(c.value))));
      chosen = chosen.filter(
        (entry, index, all) =>
          all.findIndex((other) => other.token.path === entry.token.path) === index,
      );
      if (typeof value === 'object')
        chosen.sort((a, b) => nearest.indexOf(key(a.value)) - nearest.indexOf(key(b.value)));
      unplaced =
        job?.kind === 'paints' && chosen.every((c) => roleOf(c.token.path).use === undefined);
    }
    if (variable && !chosen.length) {
      const job = [variable.meaning ?? (variable.brand ? 'brand' : undefined), variable.use];
      return note(`the system has no ${job.filter(Boolean).join(' ')} token for ${variable.name}`);
    }
    const offered = chosen.map(
      (c) =>
        `${c.token.path} (${role === 'colour' && !equal.length && typeof c.value === 'object' ? colourHex(c.value.key) : c.rendered})`,
    );
    const names = offered.join(', ');
    const closestRole = closest ? roleOf(closest.token.path) : {};
    const closestToken =
      closest && typeof closest.value === 'object'
        ? `${closest.token.path} (${colourHex(closest.value.key)})`
        : '';
    const closestName = `${closestToken}, a ${closest ? describeRole(closest.token.path) : ''} token`;
    const message = closest
      ? closestRole.use === use && closestRole.meaning
        ? `is not a colour token; the closest is ${closestName}: use it only if this ${use} means ${closestRole.meaning}`
        : `matches no ${use} token; the closest is ${closestName}, so using it would change what the colour means`
      : equal.length
        ? `Use ${names}.`
        : `is not a ${role} token; nearest${unplaced ? ` by value (their names give no ${use} role)` : ''}: ${names}`;
    const match = equal.length === 1 ? equal[0] : undefined;
    let replacement = match ? `var(${tokenName(match.token.path, config)})` : '';
    if (raw.startsWith('-')) replacement = `calc(-1 * ${replacement})`;
    if (numeric) replacement = `"${replacement}"`;
    findings.push({
      ruleId: rule.record.id,
      tier: rule.record.tier,
      layer: rule.layer,
      detector: id,
      location: at,
      observed,
      message,
      ...(match && !arbitrary ? { fix: { replacement, note: `Use ${match.token.path}` } } : {}),
      tokens: closest ? [closestToken].filter(Boolean) : offered,
    });
  };
  for (const decl of source.declarations) {
    let role: Role | undefined;
    if (id === 'literal-colour' && decl.property !== 'font-family' && decl.property !== 'font')
      role = 'colour';
    if (
      id === 'literal-spacing' &&
      params.properties?.some((property) => property.toLowerCase() === decl.property)
    )
      role = 'spacing';
    if (id === 'literal-type')
      role = (
        {
          'font-size': 'size',
          'line-height': 'leading',
          'font-weight': 'weight',
          'font-family': 'family',
        } as Record<string, Role>
      )[decl.property];
    if (!role) continue;
    const literals = role === 'family' ? [{ text: decl.value, offset: 0 }] : parts(decl.value);
    for (const part of literals) {
      const observed = decl.numeric
        ? source.text.slice(decl.offset, decl.offset + part.text.replace(/px$/, '').length)
        : part.text;
      report(
        role,
        observed,
        part.text,
        decl.positions?.[part.offset] ?? decl.offset + part.offset,
        !!decl.numeric,
        false,
        jobOf(decl.property),
        themeOf(decl.context ?? []),
      );
    }
  }
  for (const cls of source.classes)
    for (const match of cls.text.matchAll(/\S+/g)) {
      const word = match[0];
      const arbitrary = /(?:^|:)!?(-?)([\w-]+)-\[([^\]]+)\]!?$/.exec(word);
      if (!arbitrary) continue;
      const prefix = arbitrary[2] ?? '';
      const raw = arbitrary[3] ?? '';
      let role: Role | undefined;
      if (id === 'literal-colour' && colour(raw)) role = 'colour';
      if (id === 'literal-spacing' && spacingPrefixes.has(prefix)) role = 'spacing';
      if (id === 'literal-type')
        role = prefix === 'text' ? 'size' : prefix === 'leading' ? 'leading' : undefined;
      if (role)
        report(
          role,
          word,
          raw,
          cls.positions?.[match.index] ?? cls.offset + match.index,
          false,
          true,
          paintedBy(prefix),
          word.split(':').slice(0, -1).includes('dark') ? 'dark' : undefined,
        );
    }
  return findings;
}
