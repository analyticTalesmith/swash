// From ../prism src/logic/checks/expressionValues.ts at e84c223.
import { position, type Source } from '../data/sourceCss';
import { resolveTokenValue, type Token } from '@swash/design';
import type { SwashJson } from '@swash/design';
import type { Finding } from '../schemas/finding';
import type { Rule } from '@swash/design';
import { tokenName, tokenValue } from '@swash/design';

const object = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

export function expressionValues(
  source: Source,
  file: string,
  rule: Rule,
  tokens: readonly Token[],
  config: SwashJson,
  files: readonly { file: string; data: unknown }[],
): Finding[] {
  const data = files.find((f) => f.file === 'design/tokens/expression.json')?.data;
  if (!object(data) || !object(data.expression)) return [];
  const findings: Finding[] = [];
  for (const [name, node] of Object.entries(data.expression)) {
    if (!object(node) || !object(node.$extensions) || !object(node.$extensions.swash)) continue;
    const swash = node.$extensions.swash;
    if (
      (swash.expression !== 'range' && swash.expression !== 'set') ||
      !Array.isArray(swash.properties)
    )
      continue;
    const path = `expression.${name}`;
    const members = tokens.filter(
      (t) =>
        t.file === 'design/tokens/expression.json' &&
        t.path.startsWith(`${path}.`) &&
        !t.path.slice(path.length + 1).includes('.'),
    );
    const values = members.map((t) => {
      const value = tokenValue(t.type, resolveTokenValue(t, tokens), config) ?? '';
      return value === '0px' || value === '0rem' || value === '0deg'
        ? '0'
        : value + (t.unit && value !== '0' ? t.unit : '');
    });
    for (const decl of source.declarations) {
      const candidates =
        decl.property === 'transform' && swash.properties.includes('rotate')
          ? [...decl.value.matchAll(/rotate\(\s*(var\([^)]*\)|[^)]*)\s*\)/gi)].map((m) => ({
              property: 'rotate',
              value: (m[1] ?? '').trim(),
            }))
          : swash.properties.includes(decl.property)
            ? [{ property: decl.property, value: decl.value.trim() }]
            : [];
      for (const candidate of candidates) {
        const raw = candidate.value;
        if (/^(?:0(?:[a-z%]+)?|none|inherit)$/i.test(raw)) continue;
        if (/^(?:calc|min|max|clamp|env)\(/i.test(raw)) continue;
        const variable = /^var\(\s*(--[\w-]+)\s*\)$/i.exec(raw);
        let allowed = variable
          ? members.some((t) => tokenName(t.path, config) === variable[1])
          : values.includes(raw);
        if (!variable && swash.expression === 'range') {
          const parse = (v: string) => /^(-?(?:\d+(?:\.\d*)?|\.\d+))([a-z%]*)$/i.exec(v);
          const actual = parse(raw),
            min = parse(values[members.findIndex((t) => t.path === `${path}.min`)] ?? ''),
            max = parse(values[members.findIndex((t) => t.path === `${path}.max`)] ?? '');
          if (actual && min && max) {
            const [, a, au] = actual,
              [, lo, lu] = min,
              [, hi, hu] = max;
            if ((au === lu || Number(lo) === 0) && (au === hu || Number(hi) === 0))
              allowed = Number(a) >= Number(lo) && Number(a) <= Number(hi);
          }
        }
        if (allowed) continue;
        const detail =
          swash.expression === 'range'
            ? `${values[members.findIndex((t) => t.path === `${path}.min`)]} to ${values[members.findIndex((t) => t.path === `${path}.max`)]}`
            : values.join(', ');
        findings.push({
          ruleId: rule.record.id,
          tier: rule.record.tier,
          layer: rule.layer,
          detector: 'expression-value-outside',
          location: { file, ...position(source.text, decl.motion?.start ?? decl.offset) },
          observed: raw,
          message: `${candidate.property}: ${raw} ${swash.expression === 'range' ? 'is outside' : 'is not in'} ${path} (${detail})`,
        });
      }
    }
  }
  return findings;
}
