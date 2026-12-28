// From ../prism src/logic/checks/drift.ts at e84c223.
import ts from 'typescript';
import { editDistance, NEAREST_COUNT, visibleValue } from '@swash/design';
import { position, type Source } from '../data/sourceCss';
import { compareText, type ProjectFiles } from '@swash/design';
import { parseFrontMatter } from '@swash/design';
import { ComponentEntry } from '@swash/design';
import type { Token } from '@swash/design';
import type { SwashJson } from '@swash/design';
import type { Finding } from '../schemas/finding';
import type { Rule } from '@swash/design';
import { projectTokens, tokenName } from '@swash/design';

export function variableDrift(
  source: Source,
  file: string,
  rule: Rule,
  tokens: readonly Token[],
  config: SwashJson,
  tokenFiles: readonly { file: string; data: unknown }[],
): Finding[] {
  if (!tokenFiles.length) return [];
  const names = new Set(
    [...projectTokens(tokenFiles, config).values()].flatMap((text) =>
      [...text.matchAll(/(--[\w-]+)\s*:/g)].map((m) => m[1] ?? ''),
    ),
  );
  const prefix = [config.orgPrefix, config.projectPrefix].filter(Boolean).join('-');
  const groups = new Set(tokens.map((t) => t.path.split('.')[0]));
  const findings: Finding[] = [];
  for (const decl of source.declarations) {
    for (const match of visibleValue(decl.value).matchAll(/var\(\s*(--[\w-]+)/g)) {
      const name = match[1] ?? '';
      if (
        !(prefix
          ? name.startsWith(`--${prefix}-`)
          : groups.has(name.slice('--'.length).split('-')[0])) ||
        names.has(name)
      )
        continue;
      let end = match.index + match[0].length;
      let depth = 1;
      while (end < decl.value.length && depth) {
        if (decl.value[end] === '(') depth++;
        if (decl.value[end] === ')') depth--;
        end++;
      }
      const nearest = tokens
        .map((token) => ({ token, name: tokenName(token.path, config) }))
        .sort(
          (a, b) =>
            editDistance(name, a.name) - editDistance(name, b.name) ||
            compareText(a.token.path, b.token.path),
        )
        .slice(0, NEAREST_COUNT);
      const offered = nearest.map((n) => `${n.token.path} (${n.name})`);
      findings.push({
        ruleId: rule.record.id,
        tier: rule.record.tier,
        layer: rule.layer,
        detector: 'token-variable',
        location: {
          file,
          ...position(source.text, decl.positions?.[match.index] ?? decl.offset + match.index),
        },
        observed: decl.value.slice(match.index, end),
        message: `is not a token variable; nearest: ${offered.join(', ')}`,
        tokens: offered,
      });
    }
  }
  return findings;
}

function readExports(
  text: string,
  file: string,
): { names: { name: string; line: number; column: number }[]; unknown: boolean } {
  const tree = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true);
  if (
    (tree as ts.SourceFile & { parseDiagnostics: readonly ts.Diagnostic[] }).parseDiagnostics.length
  )
    return { names: [], unknown: true };
  const names: { name: string; line: number; column: number }[] = [];
  let unknown = false;
  const add = (name: ts.Identifier | ts.StringLiteral) => {
    const position = tree.getLineAndCharacterOfPosition(name.getStart(tree));
    names.push({ name: name.text, line: position.line + 1, column: position.character + 1 });
  };
  const binding = (name: ts.BindingName): void => {
    if (ts.isIdentifier(name)) add(name);
    else
      for (const element of name.elements) if (ts.isBindingElement(element)) binding(element.name);
  };
  for (const node of tree.statements) {
    if (ts.isExportDeclaration(node)) {
      if (!node.exportClause) unknown = true;
      else if (ts.isNamedExports(node.exportClause))
        for (const element of node.exportClause.elements) add(element.name);
    } else if (ts.isExportAssignment(node) && ts.isIdentifier(node.expression))
      add(node.expression);
    else if (
      ts.canHaveModifiers(node) &&
      ts.getModifiers(node)?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword)
    ) {
      if (
        (ts.isFunctionDeclaration(node) ||
          ts.isClassDeclaration(node) ||
          ts.isEnumDeclaration(node) ||
          ts.isInterfaceDeclaration(node) ||
          ts.isTypeAliasDeclaration(node)) &&
        node.name
      )
        add(node.name);
      else if (ts.isVariableStatement(node))
        for (const declaration of node.declarationList.declarations) binding(declaration.name);
    }
  }
  return { names, unknown };
}
function exported(text: string, file: string, name: string): boolean {
  const result = readExports(text, file);
  return result.unknown || result.names.some((item) => item.name === name);
}
export async function componentDrift(
  files: ProjectFiles,
  file: string,
  rule: Rule,
): Promise<Finding[]> {
  const text = await files.read(file);
  const parsed = parseFrontMatter(text, '');
  if ('problem' in parsed) return [];
  const entry = ComponentEntry.parse(parsed.data);
  if (!entry.code) return [];
  const loc = await files.locate(entry.code);
  const missing = !('kind' in loc) || loc.kind !== 'file';
  const absent =
    !missing &&
    entry.export &&
    /\.(?:js|jsx|mjs|cjs|ts|tsx|mts|cts)$/i.test(entry.code) &&
    !exported(await files.read(entry.code), entry.code, entry.export);
  if (!missing && !absent) return [];
  const field = missing ? 'code' : 'export';
  const observed = missing ? entry.code : (entry.export ?? '');
  return [
    {
      ruleId: rule.record.id,
      tier: rule.record.tier,
      layer: rule.layer,
      detector: 'component-code',
      location: {
        file,
        line:
          text.split(/\r?\n/).findIndex((line) => new RegExp(`^\\s*${field}\\s*:`).test(line)) + 1,
        column: 1,
      },
      observed,
      message: missing
        ? `${entry.code} does not exist`
        : `${entry.code} has no export named ${entry.export}`,
    },
  ];
}

export function componentExports(
  text: string,
  file: string,
): { name: string; line: number; column: number }[] {
  return readExports(text, file).names.filter((item) => /^[A-Z]/.test(item.name));
}
