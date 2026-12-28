// From ../prism src/logic/sync/sync.ts at e84c223, with its input from ../prism src/schemas/sync.ts.
import { componentExports } from '@swash/checks';
import {
  DesignError,
  Slug,
  compareText,
  parseFrontMatter,
  parseTokens,
  type ProjectFiles,
} from '@swash/design';
import postcss from 'postcss';
import ts from 'typescript';
import { stringify } from 'yaml';
import { z } from 'zod';
import { writeMissingSettings } from '../settings';
import { variableReader, type Declaration } from './cssVariables';

export const SyncInput = z.strictObject({
  proposal: Slug.default('sync').describe(
    'The id of the new proposal folder under design/work/; it must not exist yet.',
  ),
  paths: z
    .array(z.string().min(1))
    .min(1)
    .optional()
    .describe(
      'Files or folders to scan, relative to the project root; default: the whole project.',
    ),
});

type Item = { path: string; type: string; value: unknown; from: string };
type Component = { id: string; code: string; export: string };
type Skip = { from: string; text: string; reason: string };
type Computed = { from: string; path: string; text: string; value: string };

/**
 * Observes an existing project: the theme's CSS variables (the dark theme's too), DTCG token files and
 * exported components without an entry. Writes them as a new proposal under design/work/ for the person to
 * review, and reports every value it skipped and why, and every calc() it had to work out.
 */
export async function sync({ proposal, paths }: z.output<typeof SyncInput>, files: ProjectFiles) {
  const folder = `design/work/${proposal}`;
  if ('kind' in (await files.locate(folder))) throw new DesignError(`${folder} already exists`);
  const listed = await files.list(paths);
  const entries =
    'kind' in (await files.locate('design/components'))
      ? await files.list(['design/components'])
      : [];
  const documented = new Set<string>();
  for (const item of entries.filter((x) => x.file.endsWith('.md') && !x.unreadable)) {
    const parsed = parseFrontMatter(await files.read(item.file), '');
    if (!('problem' in parsed)) {
      const entry = parsed.data as { code?: string; export?: string };
      documented.add(`${entry.code}:${entry.export}`);
    }
  }
  const metadata = new Map<
    string,
    { token: Record<string, unknown>; groups: Record<string, unknown>[] }
  >();
  const tokens: Item[] = [],
    darkTokens: (Item & { raw: string })[] = [],
    components: Component[] = [],
    skipped: Skip[] = [],
    computed: Computed[] = [];
  /** The declaration an alias came from and the variable it names, to report it by when its target has no token. */
  const aliases = new Map<Item, { ref: string; raw: string }>();
  const sources = new Map<string, string>(),
    componentSources = new Map<string, string>(),
    ids = new Set<string>();
  const add = (item: Item, text: string) => {
    const conflict = [...sources.keys()].find(
      (path) =>
        path === item.path || path.startsWith(`${item.path}.`) || item.path.startsWith(`${path}.`),
    );
    const previous = conflict && sources.get(conflict);
    if (previous)
      skipped.push({
        from: item.from,
        text,
        reason: `${item.path} conflicts with ${conflict} at ${previous}; skipped ${item.from}`,
      });
    else {
      sources.set(item.path, item.from);
      tokens.push(item);
    }
  };
  const scanned = listed.filter(
    (item) =>
      !item.unreadable &&
      !item.file
        .split('/')
        .some((part) => part.startsWith('.') || part === 'design' || part === 'node_modules'),
  );
  // Every stylesheet's variables first: a name's token can depend on a declaration in another file.
  const variables = new Map<string, Declaration[]>();
  for (const { file } of scanned) {
    if (!file.endsWith('.css')) continue;
    const text = await files.read(file);
    const declarations: Declaration[] = [];
    variables.set(file, declarations);
    let root;
    try {
      root = postcss.parse(text, { from: file });
    } catch {
      skipped.push({ from: file, text: '', reason: 'could not parse CSS' });
      continue;
    }
    root.walkDecls((decl) => {
      if (!decl.prop.startsWith('--')) return;
      const ancestors: { type: string; selector?: string; params?: string; name?: string }[] = [];
      for (let parent: postcss.Node | undefined = decl.parent; parent; parent = parent.parent)
        ancestors.push(parent);
      const dark = ancestors.some(
        (node) =>
          (node.type === 'rule' &&
            /(?:\.dark\b|\[data-theme\s*=\s*["']?dark["']?\])/.test(node.selector ?? '')) ||
          (node.type === 'atrule' && /prefers-color-scheme\s*:\s*dark/.test(node.params ?? '')),
      );
      const eligible = ancestors.some(
        (node) =>
          (node.type === 'rule' &&
            /(?:^|[,\s])(?::root|html)(?:$|[,\s.:#[])/.test(node.selector ?? '')) ||
          (node.type === 'atrule' && node.name === 'theme'),
      );
      const from = `${file}:${decl.source?.start?.line ?? 1}`;
      if (!eligible && !dark) return;
      declarations.push({ prop: decl.prop, value: decl.value.trim(), dark, from });
    });
  }
  const reader = variableReader([...variables.values()].flat());
  for (const { file } of scanned) {
    if (file.endsWith('.css')) {
      for (const declaration of variables.get(file) ?? []) {
        const { from } = declaration;
        const raw = `${declaration.prop}: ${declaration.value}`;
        const reading = reader.read(declaration);
        if (reading.kind === 'same') continue;
        if (reading.kind === 'skip') {
          skipped.push({ from, text: raw, reason: reading.reason });
          continue;
        }
        const { path, type, value } = reading;
        const item: Item = { path, type, value, from };
        if (reading.ref) aliases.set(item, { ref: reading.ref, raw });
        if (reading.computed) computed.push({ from, path, text: raw, value: reading.computed });
        if (declaration.dark) darkTokens.push(Object.assign(item, { raw }));
        else add(item, raw);
      }
      continue;
    }
    const text = await files.read(file);
    if (/(?:^|\/)(?:tokens|[^/]+\.tokens)\.json$/.test(file)) {
      try {
        const data: unknown = JSON.parse(text);
        const parsed = parseTokens([{ file: 'tokens.json', data }]);
        if (parsed.problems.length) {
          skipped.push({
            from: file,
            text: '',
            reason: parsed.problems.map((p) => `${p.field}: ${p.message}`).join('; '),
          });
          continue;
        }
        const tree = ts.parseJsonText(file, text);
        const locations = new Map<string, number>();
        const visit = (node: ts.Node, path: string[]): void => {
          if (!ts.isObjectLiteralExpression(node)) return;
          for (const prop of node.properties) {
            if (!ts.isPropertyAssignment(prop) || !ts.isStringLiteral(prop.name)) continue;
            const key = prop.name.text;
            if (key === '$value')
              locations.set(
                path.join('.'),
                tree.getLineAndCharacterOfPosition(prop.name.getStart(tree)).line + 1,
              );
            else if (!key.startsWith('$')) visit(prop.initializer, [...path, key]);
          }
        };
        if (tree.statements[0] && ts.isExpressionStatement(tree.statements[0]))
          visit(tree.statements[0].expression, []);
        for (const token of parsed.tokens) {
          let node = data as Record<string, unknown>;
          const groups: Record<string, unknown>[] = [];
          for (const part of token.path.split('.')) {
            groups.push(node);
            node = node[part] as Record<string, unknown>;
          }
          metadata.set(`${file}:${token.path}`, { token: node, groups });
          add(
            {
              path: token.path,
              type: token.type,
              value: token.value,
              from: `${file}:${locations.get(token.path) ?? 1}`,
            },
            token.path,
          );
        }
      } catch {
        skipped.push({ from: file, text: '', reason: 'invalid JSON' });
      }
    } else if (/\.[jt]sx$/.test(file)) {
      for (const name of componentExports(text, file)) {
        const id = name.name
          .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
          .replace(/([A-Z])([A-Z][a-z])/g, '$1-$2')
          .toLowerCase();
        const from = `${file}:${name.line}`;
        if (documented.has(`${file}:${name.name}`))
          skipped.push({ from, text: name.name, reason: 'already has an entry' });
        else if (ids.has(id))
          skipped.push({ from, text: name.name, reason: `component id ${id} already discovered` });
        else {
          ids.add(id);
          components.push({ id, code: file, export: name.name });
          componentSources.set(id, from);
        }
      }
    }
  }
  const resolve = (item: Item, seen: Set<string>): string | undefined => {
    if (item.type) return item.type;
    const target = /^\{([^{}]+)\}$/.exec(String(item.value))?.[1];
    if (!target || seen.has(item.path)) return undefined;
    const other = tokens.find((candidate) => candidate.path === target);
    return other ? resolve(other, new Set([...seen, item.path])) : undefined;
  };
  for (const item of [...tokens]) {
    if (item.type) continue;
    const type = resolve(item, new Set());
    if (type) item.type = type;
    else {
      tokens.splice(tokens.indexOf(item), 1);
      const alias = aliases.get(item);
      skipped.push({
        from: item.from,
        text: alias?.raw ?? item.path,
        reason: `points at ${alias?.ref}, which could not be read`,
      });
    }
  }
  const dark = new Map<string, Item>();
  for (const item of darkTokens) {
    const main = tokens.find((token) => token.path === item.path);
    const target = !item.type ? /^\{([^{}]+)\}$/.exec(String(item.value))?.[1] : undefined;
    const targetToken = target && tokens.find((token) => token.path === target);
    if (!main) skipped.push({ from: item.from, text: item.raw, reason: 'not in the main theme' });
    else if (target && !targetToken)
      skipped.push({
        from: item.from,
        text: item.raw,
        reason: `points at ${aliases.get(item)?.ref}, which could not be read`,
      });
    else if (targetToken && targetToken.type !== main.type)
      skipped.push({
        from: item.from,
        text: item.raw,
        reason: `does not match the main theme type ${main.type}`,
      });
    else if (item.type && item.type !== main.type)
      skipped.push({
        from: item.from,
        text: item.raw,
        reason: `does not match the main theme type ${main.type}`,
      });
    else if (!dark.has(item.path)) dark.set(item.path, { ...item, type: main.type });
    else
      skipped.push({
        from: item.from,
        text: item.raw,
        reason: `${item.path} conflicts with ${item.path} at ${dark.get(item.path)?.from}; skipped ${item.from}`,
      });
  }
  const tokenFiles = new Map<string, Record<string, unknown>>();
  for (const item of [...tokens, ...dark.values()]) {
    const parts = item.path.split('.');
    const group = parts[0] ?? '';
    const fileGroup = dark.get(item.path) === item ? `themes/dark/${group}` : group;
    const data = tokenFiles.get(fileGroup) ?? {};
    tokenFiles.set(fileGroup, data);
    let node = data;
    const meta = metadata.get(`${item.from.replace(/:\d+$/, '')}:${item.path}`);
    for (const [index, part] of parts.slice(0, -1).entries()) {
      const group = meta?.groups[index + 1];
      const parent = meta?.groups[index];
      if (parent)
        for (const [key, value] of Object.entries(parent))
          if (key.startsWith('$')) node[key] ??= value;
      node[part] ??= {};
      node = node[part] as Record<string, unknown>;
      if (group)
        for (const [key, value] of Object.entries(group))
          if (key.startsWith('$')) node[key] ??= value;
    }
    node[parts.at(-1) ?? ''] = {
      ...meta?.token,
      ...(item.type ? { $type: item.type } : {}),
      $value: item.value,
      $extensions: {
        ...(meta?.token.$extensions as Record<string, unknown> | undefined),
        swash: { source: 'observed', from: item.from },
      },
    };
  }
  const output = new Map<string, string>();
  for (const [group, data] of tokenFiles)
    output.set(`${folder}/tokens/${group}.json`, `${JSON.stringify(data, null, '  ')}\n`);
  for (const component of components)
    output.set(
      `${folder}/components/${component.id}.md`,
      `---\n${stringify({ ...component, source: 'observed', from: componentSources.get(component.id) })}---\n\n## Use it for\n\n## Do not use it for\n`,
    );
  skipped.sort((a, b) => {
    const split = (from: string): [string, number] => {
      const match = /^(.*):(\d+)$/.exec(from);
      return match ? [match[1] ?? '', Number(match[2])] : [from, 0];
    };
    const [aFile, aLine] = split(a.from);
    const [bFile, bLine] = split(b.from);
    return compareText(aFile, bFile) || aLine - bLine;
  });
  // A sum whose token was then skipped is in `skipped`, not here.
  const kept = new Set([...tokens, ...dark.values()].map((item) => `${item.from} ${item.path}`));
  const worked = computed.filter((item) => kept.has(`${item.from} ${item.path}`));
  const written = [...output.keys()].sort();
  for (const file of written) await files.checkGenerated(file);
  const settings = await writeMissingSettings(files);
  for (const file of written) await files.write(file, output.get(file) ?? '');
  return {
    proposal,
    written: [...settings, ...written].sort(compareText),
    tokens,
    components,
    skipped,
    ...(worked.length ? { computed: worked } : {}),
  };
}
