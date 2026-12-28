// From ../prism src/data/tokenPositions.ts at e84c223.
import ts from 'typescript';

export function tokenValuePosition(text: string, path: string): { line: number; column: number } {
  const source = ts.parseJsonText('tokens.json', text);
  let current: ts.Node | undefined = source.statements[0];
  if (current && ts.isExpressionStatement(current)) current = current.expression;
  for (const part of [...path.split('.'), '$value']) {
    if (!current || !ts.isObjectLiteralExpression(current)) break;
    const property: ts.ObjectLiteralElementLike | undefined = current.properties.find(
      (item) =>
        ts.isPropertyAssignment(item) && item.name.getText(source).replace(/^"|"$/g, '') === part,
    );
    if (!property || !ts.isPropertyAssignment(property)) break;
    if (part === '$value') {
      const position = source.getLineAndCharacterOfPosition(property.name.getStart(source));
      return { line: position.line + 1, column: position.character + 1 };
    }
    current = property.initializer;
  }
  return { line: 1, column: 1 };
}
