// From ../prism src/data/rules.ts at e84c223. Changed: parseRules split out, so a bundled build can parse
// the rule texts it embeds.
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { parse } from 'yaml';
import { DesignError } from '../errors';
import { type Layer, type ProjectRule, type Rule, RuleRecord } from '../schemas/rule';
import { compareText } from './projectFiles';

export async function loadRules(folder: string, layer: Layer): Promise<Rule[]> {
  const names = (await readdir(folder)).filter((name) => name.endsWith('.yaml'));
  const files = await Promise.all(
    names.map(async (name) => {
      const file = path.join(folder, name);
      return { file, text: await readFile(file, 'utf8') };
    }),
  );
  return parseRules(files, layer);
}

/** Rule records from their YAML texts, in file name order; an id used twice is refused. */
export function parseRules(files: readonly { file: string; text: string }[], layer: Layer): Rule[] {
  const seen = new Map<string, string>();
  const rules: Rule[] = [];
  for (const { file, text } of [...files].sort((a, b) => compareText(a.file, b.file))) {
    const record = parseRecord(file, text);
    const earlier = seen.get(record.id);
    if (earlier !== undefined) {
      throw new DesignError(`The rule id "${record.id}" is used by both ${earlier} and ${file}.`);
    }
    seen.set(record.id, file);
    rules.push({ record, layer });
  }
  return rules;
}

function parseRecord(file: string, text: string): RuleRecord {
  let data: unknown;
  try {
    data = parse(text);
  } catch (error) {
    throw new DesignError(`The rule file ${file} is not valid YAML: ${(error as Error).message}`);
  }
  const result = RuleRecord.safeParse(data);
  if (!result.success) {
    const issue = result.error.issues[0];
    const field = issue?.path.join('.') || '(top level)';
    throw new DesignError(
      `The rule file ${file} has a bad field "${field}": ${issue?.message ?? ''}.`,
    );
  }
  return result.data;
}

/** The project layer over the shipped rules; assumes the layer was validated. */
export function resolveRules(shipped: readonly Rule[], project: readonly ProjectRule[]): Rule[] {
  const byId = new Map(project.map((entry) => [entry.id, entry]));
  const resolved = shipped.map((rule): Rule => {
    const entry = byId.get(rule.record.id);
    if (!entry) return rule;
    return {
      record: {
        ...rule.record,
        params: { ...rule.record.params, ...entry.params },
        guidance: entry.guidance ?? rule.record.guidance,
      },
      layer: 'project',
      ...('off' in entry && entry.off !== undefined ? { off: entry.off } : {}),
    };
  });
  const shippedIds = new Set(shipped.map((rule) => rule.record.id));
  const added = project
    .filter((entry): entry is RuleRecord => !shippedIds.has(entry.id) && 'tier' in entry)
    .sort((a, b) => compareText(a.id, b.id))
    .map((record): Rule => ({ record, layer: 'project' }));
  return [...resolved, ...added];
}
