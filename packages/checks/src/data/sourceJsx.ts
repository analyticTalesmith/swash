// From ../prism src/data/sourceJsx.ts at e84c223.
import ts from 'typescript';
import type { Source } from './sourceCss';
import { decodedPositions } from './sourcePositions';
const unitless = new Set(['line-height', 'font-weight', 'opacity', 'z-index', 'flex']);
export function readJsx(text: string, file: string): Source {
  const tree = ts.createSourceFile(
    file,
    text,
    ts.ScriptTarget.Latest,
    true,
    file.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.JSX,
  );
  const errors = (tree as ts.SourceFile & { parseDiagnostics: readonly ts.Diagnostic[] })
    .parseDiagnostics;
  const first = errors[0];
  if (first) throw new Error(ts.flattenDiagnosticMessageText(first.messageText, '\n'));
  const result: Source = { text, declarations: [], classes: [] };
  const visit = (node: ts.Node): void => {
    if (ts.isJsxAttribute(node)) {
      const name = node.name.getText(tree);
      const init = node.initializer;
      if ((name === 'className' || name === 'class') && init && ts.isStringLiteral(init))
        result.classes.push({ text: init.text, offset: init.getStart(tree) + 1 });
      if (
        name === 'style' &&
        init &&
        ts.isJsxExpression(init) &&
        init.expression &&
        ts.isObjectLiteralExpression(init.expression)
      ) {
        for (const prop of init.expression.properties) {
          if (
            !ts.isPropertyAssignment(prop) ||
            !(ts.isIdentifier(prop.name) || ts.isStringLiteral(prop.name))
          )
            continue;
          const property = prop.name.text
            .replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)
            .toLowerCase();
          const value = prop.initializer;
          if (ts.isStringLiteral(value)) {
            const offset = value.getStart(tree) + 1;
            const raw = value.getText(tree).slice(1, -1);
            const positions = decodedPositions(
              raw,
              value.text,
              offset,
              /\\(?:u\{[\da-f]+\}|u[\da-f]{4}|x[\da-f]{2}|\r?\n|.)/gi,
              (part) => {
                const scanner = ts.createScanner(
                  ts.ScriptTarget.Latest,
                  false,
                  ts.LanguageVariant.Standard,
                  "'" + part + "'",
                );
                scanner.scan();
                return scanner.getTokenValue();
              },
            );
            result.declarations.push({
              property,
              value: value.text,
              offset,
              positions,
            });
          } else if (
            ts.isNumericLiteral(value) ||
            (ts.isPrefixUnaryExpression(value) &&
              value.operator === ts.SyntaxKind.MinusToken &&
              ts.isNumericLiteral(value.operand))
          ) {
            const raw = value.getText(tree);
            result.declarations.push({
              property,
              value: raw + (unitless.has(property) || Number(raw) === 0 ? '' : 'px'),
              offset: value.getStart(tree),
              numeric: true,
            });
          }
        }
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(tree);
  return result;
}
