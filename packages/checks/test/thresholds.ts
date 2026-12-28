// From ../prism tests/support/thresholds.ts at e84c223.
import ts from 'typescript';

export interface TypedNumber {
  file: string;
  line: number;
  value: number;
}

/** A number that is not a threshold, allowed in one file with the reason it is there. */
export interface AllowedNumber {
  file: string;
  value: number;
  reason: string;
}

/** Every number literal in the sources other than 0, 1, list indexes and the allowed ones. */
export function findTypedNumbers(
  sources: readonly { file: string; text: string }[],
  allowed: readonly AllowedNumber[] = [],
): TypedNumber[] {
  const found: TypedNumber[] = [];
  for (const { file, text } of sources) {
    const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true);
    const visit = (node: ts.Node): void => {
      const parent = node.parent as ts.Node | undefined;
      const isIndex =
        parent !== undefined &&
        ts.isElementAccessExpression(parent) &&
        parent.argumentExpression === node;
      if (ts.isNumericLiteral(node) && !isIndex) {
        const value = Number(node.text);
        const isAllowed =
          value === 0 || value === 1 || allowed.some((a) => a.file === file && a.value === value);
        if (!isAllowed) {
          const line = source.getLineAndCharacterOfPosition(node.getStart()).line + 1;
          found.push({ file, line, value });
        }
      }
      ts.forEachChild(node, visit);
    };
    visit(source);
  }
  return found;
}
