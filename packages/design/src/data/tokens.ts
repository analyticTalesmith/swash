// From ../prism src/data/tokens.ts at e84c223.
/** The file name of a `/` path, without `ext`; the same in Node and in a browser. */
const basename = (file: string, ext = ''): string => {
  const name = file.slice(file.lastIndexOf('/') + 1);
  return ext && name.endsWith(ext) ? name.slice(0, -ext.length) : name;
};
import type { Problem } from '../schemas/designFolder';

export interface Token {
  file: string;
  path: string;
  type: string;
  value: unknown;
  description?: string;
  unit?: string;
}
export const observedWeight = (value: number): boolean =>
  Number.isInteger(value) && value >= 100 && value <= 900;
export const weights: Record<string, number> = {
  thin: 100,
  hairline: 100,
  'extra-light': 200,
  'ultra-light': 200,
  light: 300,
  normal: 400,
  regular: 400,
  book: 400,
  medium: 500,
  'semi-bold': 600,
  'demi-bold': 600,
  bold: 700,
  'extra-bold': 800,
  'ultra-bold': 800,
  black: 900,
  heavy: 900,
  'extra-black': 950,
  'ultra-black': 950,
};
const types = new Set([
  'color',
  'dimension',
  'duration',
  'fontFamily',
  'fontWeight',
  'cubicBezier',
  'number',
  'shadow',
  'strokeStyle',
  'border',
  'transition',
  'gradient',
  'typography',
]);
const object = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);
export const alias = (v: unknown): string | undefined =>
  typeof v === 'string' ? /^\{([^{}]+)\}$/.exec(v)?.[1] : undefined;

export function parseTokens(
  files: readonly { file: string; data: unknown }[],
  base: readonly Token[] = [],
): {
  tokens: Token[];
  problems: Problem[];
} {
  const tokens: Token[] = [];
  const problems: Problem[] = [];
  const seen = new Map<string, Token>(base.map((token) => [token.path, token]));
  const groups = new Set<string>();
  for (const token of base) {
    const parts = token.path.split('.');
    while (parts.length > 1) {
      parts.pop();
      groups.add(parts.join('.'));
    }
  }
  const names = new Map<string, string>();
  const add = (file: string, field: string, message: string) =>
    problems.push({ file, field, message });
  for (const { file, data } of [...files].sort((a, b) =>
    a.file < b.file ? -1 : a.file > b.file ? 1 : 0,
  )) {
    const group = basename(file, '.json');
    if (!/^[a-z0-9_-]+$/.test(group))
      add(file, '(file)', 'must have a lower case name, so it works on every file system');
    else if (['index', 'tailwind', 'shadcn'].includes(group))
      add(file, '(file)', 'has a name Swash uses for a generated file; rename it');
    if (!object(data)) {
      add(file, '(file)', 'must be a JSON object');
      continue;
    }
    if ('$value' in data) {
      add(file, '(file)', 'must hold groups; a token at the top of a file has no name');
      continue;
    }
    const walk = (node: Record<string, unknown>, path: string, inherited?: string): void => {
      for (const key of Object.keys(node).filter((k) => k.startsWith('$'))) {
        if (!['$type', '$value', '$description', '$extensions', '$deprecated'].includes(key))
          add(
            file,
            path ? `${path}.${key}` : key,
            key === '$ref'
              ? "the resolver is generated; put a theme's values in design/tokens/themes/<name>/"
              : 'is not a known field',
          );
      }
      const type = typeof node.$type === 'string' ? node.$type : inherited;
      if ('$value' in node) {
        const children = (value: Record<string, unknown>, parent: string): void => {
          for (const [key, child] of Object.entries(value)) {
            if (key.startsWith('$') || !object(child)) continue;
            const childPath = parent ? `${parent}.${key}` : key;
            if ('$value' in child)
              add(file, childPath, 'is inside a token; a token cannot hold other tokens');
            children(child, childPath);
          }
        };
        children(node, path);
        const token: Token = {
          file,
          path,
          type: type ?? '',
          value: node.$value,
          ...(object(node.$extensions) &&
          object(node.$extensions.swash) &&
          node.$extensions.swash.unit === 'deg'
            ? { unit: 'deg' }
            : {}),
          ...(typeof node.$description === 'string' ? { description: node.$description } : {}),
        };
        const prior = seen.get(path);
        if (prior && !base.includes(prior))
          add(
            file,
            path,
            base.length
              ? `is already set for this theme in ${prior.file}`
              : `is already defined in ${prior.file}`,
          );
        else {
          const name = path.replaceAll('.', '-');
          const earlier = names.get(name);
          if (earlier !== undefined)
            add(file, path, `gives the same CSS variable name as ${earlier}`);
          else names.set(name, path);
          seen.set(path, token);
          tokens.push(token);
        }
        return;
      }
      if (path) groups.add(path);
      for (const [key, value] of Object.entries(node)) {
        if (key.startsWith('$')) continue;
        const child = path ? `${path}.${key}` : key;
        if (!/^[a-zA-Z0-9_-]+$/.test(key))
          add(file, child, 'is not a valid token name; use letters, digits, - and _');
        if (object(value)) walk(value, child, type);
        else add(file, child, 'must be a group or token object');
      }
    };
    walk(data, '');
  }
  const resolved = new Map<Token, string | undefined>();
  const invalid = new Set<Token>();
  const resolve = (token: Token, chain: string[]): string | undefined => {
    if (resolved.has(token)) return resolved.get(token);
    const target = alias(token.value);
    if (!target) {
      const type = token.type || undefined;
      resolved.set(token, type);
      return type;
    }
    if (chain.includes(token.path)) {
      add(
        token.file,
        `${token.path}.$value`,
        `is part of a loop: ${[...chain.slice(chain.indexOf(token.path)), token.path].join(', ')}`,
      );
      invalid.add(token);
      return undefined;
    }
    const other = seen.get(target);
    if (!other) {
      add(
        token.file,
        `${token.path}.$value`,
        groups.has(target)
          ? `refers to ${target}, which is a group, not a token`
          : `refers to ${target}, which does not exist`,
      );
      invalid.add(token);
      resolved.set(token, token.type || undefined);
      return token.type || undefined;
    }
    const otherType = resolve(other, [...chain, token.path]);
    if (token.type && otherType && token.type !== otherType)
      add(
        token.file,
        `${token.path}.$value`,
        `refers to ${target}, which is a ${otherType}, not a ${token.type}`,
      );
    if (invalid.has(other)) invalid.add(token);
    const type = token.type || otherType;
    resolved.set(token, type);
    return type;
  };
  for (const token of tokens) {
    const type = resolve(token, []);
    token.type = type ?? '';
    if (!type) {
      if (!invalid.has(token))
        add(token.file, token.path, 'has no $type, on it or on a group above it');
      continue;
    }
    if (!types.has(type)) {
      add(token.file, `${token.path}.$type`, 'is not a supported token type');
      continue;
    }
    if (alias(token.value)) continue;
    const validate = (value: unknown, kind: string, field: string): void => {
      const fail = (message: string) => add(token.file, field, message);
      if (kind === 'color') {
        if (!object(value)) {
          fail(
            'must be a colour object, for example { "colorSpace": "oklch", "components": [0.62, 0.19, 255] }',
          );
          return;
        }
        if (
          ![
            'srgb',
            'srgb-linear',
            'display-p3',
            'oklch',
            'oklab',
            'lch',
            'lab',
            'hsl',
            'hwb',
          ].includes(String(value.colorSpace))
        )
          add(token.file, `${field}.colorSpace`, 'must be a supported colour space');
        if (
          !Array.isArray(value.components) ||
          value.components.length !== 3 ||
          !value.components.every(
            (x) => (typeof x === 'number' && Number.isFinite(x)) || x === 'none',
          )
        )
          add(token.file, `${field}.components`, 'must be three numbers or none');
        if (
          value.alpha !== undefined &&
          (typeof value.alpha !== 'number' || value.alpha < 0 || value.alpha > 1)
        )
          add(token.file, `${field}.alpha`, 'must be from 0 to 1');
      } else if (kind === 'dimension' || kind === 'duration') {
        if (!object(value)) {
          fail('must be an object with value and unit');
          return;
        }
        if (typeof value.value !== 'number' || !Number.isFinite(value.value))
          add(token.file, `${field}.value`, 'must be a number');
        if (!(kind === 'dimension' ? ['px', 'rem'] : ['ms', 's']).includes(String(value.unit)))
          add(
            token.file,
            `${field}.unit`,
            kind === 'dimension' ? 'must be px or rem' : 'must be ms or s',
          );
      } else if (kind === 'fontFamily' && Array.isArray(value) && value.length === 0)
        fail('must name at least one font');
      else if (
        kind === 'fontFamily' &&
        !(
          typeof value === 'string' ||
          (Array.isArray(value) && value.every((x) => typeof x === 'string'))
        )
      )
        fail('must be text or a list of text');
      else if (
        kind === 'fontWeight' &&
        !(
          (typeof value === 'number' && value >= 1 && value <= 1000) ||
          (typeof value === 'string' && Object.hasOwn(weights, value))
        )
      )
        fail('must be a weight from 1 to 1000 or a named weight');
      else if (kind === 'number' && (typeof value !== 'number' || !Number.isFinite(value)))
        fail('must be a number');
      else if (
        kind === 'cubicBezier' &&
        !(
          Array.isArray(value) &&
          value.length === 4 &&
          value.every((x) => typeof x === 'number' && Number.isFinite(x)) &&
          value[0] >= 0 &&
          value[0] <= 1 &&
          value[2] >= 0 &&
          value[2] <= 1
        )
      )
        fail('must be four numbers with the first and third from 0 to 1');
      else if (kind === 'shadow') {
        for (const [index, part] of (Array.isArray(value) ? value : [value]).entries()) {
          const at = Array.isArray(value) ? `${field}.${index}` : field;
          if (!object(part)) {
            add(token.file, at, 'must be a shadow object');
            continue;
          }
          for (const key of ['color', 'offsetX', 'offsetY', 'blur', 'spread']) {
            const ref = alias(part[key]);
            const expected = key === 'color' ? 'color' : 'dimension';
            if (ref) {
              const target = seen.get(ref);
              if (!target)
                add(
                  token.file,
                  `${at}.${key}`,
                  groups.has(ref)
                    ? `refers to ${ref}, which is a group, not a token`
                    : `refers to ${ref}, which does not exist`,
                );
              else {
                const actual = resolve(target, []);
                if (actual && actual !== expected)
                  add(
                    token.file,
                    `${at}.${key}`,
                    `refers to ${ref}, which is a ${actual}, not a ${expected}`,
                  );
              }
            } else validate(part[key], expected, `${at}.${key}`);
          }
          if (part.inset !== undefined && typeof part.inset !== 'boolean')
            add(token.file, `${at}.inset`, 'must be a boolean');
        }
      }
    };
    validate(token.value, type, `${token.path}.$value`);
  }
  for (const { file, data } of files) {
    if (basename(file) !== 'expression.json' || !object(data) || !object(data.expression)) continue;
    for (const [name, node] of Object.entries(data.expression)) {
      if (!object(node) || !object(node.$extensions) || !object(node.$extensions.swash)) continue;
      const swash = node.$extensions.swash;
      if (swash.expression !== 'set' && swash.expression !== 'range') continue;
      const path = `expression.${name}`;
      const children = Object.keys(node).filter((k) => !k.startsWith('$'));
      const members = children.map((k) =>
        tokens.find((t) => t.file === file && t.path === `${path}.${k}`),
      );
      if (
        swash.expression === 'range' &&
        (children.length !== 2 || !children.includes('min') || !children.includes('max'))
      )
        add(file, path, 'a range must have exactly min and max tokens');
      if (
        members.some((t) => !t) ||
        new Set(members.filter((t) => t).map((t) => `${t?.type}:${t?.unit ?? ''}`)).size > 1
      )
        add(file, path, 'members must be direct tokens of one type');
      if (
        swash.expression === 'range' &&
        members.some((t) => t && !['number', 'dimension'].includes(t.type))
      )
        add(file, path, 'range ends must be numbers, dimensions or angles');
      const props = swash.properties;
      const known = [
        'rotate',
        'border-radius',
        'border-top-left-radius',
        'border-top-right-radius',
        'border-bottom-left-radius',
        'border-bottom-right-radius',
      ];
      if (
        props !== undefined &&
        (!Array.isArray(props) || props.some((p) => typeof p !== 'string' || !known.includes(p)))
      )
        add(file, `${path}.$extensions.swash.properties`, 'must name known properties');
      if (Array.isArray(props) && props.length && members.some((t) => t?.type === 'color'))
        add(file, `${path}.$extensions.swash.properties`, 'a colour set cannot govern properties');
      const min = members[children.indexOf('min')];
      const max = members[children.indexOf('max')];
      const numeric = (t: Token | undefined): { value: number; unit: string } | undefined => {
        if (!t || invalid.has(t)) return undefined;
        const v = resolveTokenValue(t, tokens);
        if (typeof v === 'number') return { value: v, unit: t.unit ?? '' };
        if (object(v) && typeof v.value === 'number' && typeof v.unit === 'string')
          return { value: v.value, unit: v.unit };
        return undefined;
      };
      const lo = numeric(min),
        hi = numeric(max);
      if (swash.expression === 'range' && lo && hi && lo.unit === hi.unit && lo.value > hi.value)
        add(file, path, 'min must not exceed max');
    }
  }
  return { tokens, problems };
}

export function resolveTokenValue(token: Token, tokens: readonly Token[]): unknown {
  const target = alias(token.value);
  const next = target && tokens.find((item) => item.path === target);
  return next ? resolveTokenValue(next, tokens) : token.value;
}
export function tokenReferences(token: Token, path: string, tokens: readonly Token[]): boolean {
  const target = alias(token.value);
  if (!target) return false;
  if (target === path) return true;
  const next = tokens.find((item) => item.path === target);
  return next ? tokenReferences(next, path, tokens) : false;
}
