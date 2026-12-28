// From ../prism src/data/sourceHtml.ts at e84c223.
import { parse, parseFragment } from 'parse5';
import { cssDeclarations, type Source } from './sourceCss';
import { decodedPositions } from './sourcePositions';

type Node = {
  tagName?: string;
  attrs?: { name: string; value: string }[];
  childNodes?: Node[];
  content?: Node;
  sourceCodeLocation?: {
    startOffset: number;
    endOffset: number;
    startTag?: { endOffset: number };
    endTag?: { startOffset: number };
    attrs?: Record<string, { startOffset: number; endOffset: number }>;
  };
};
export function readHtml(text: string): Source {
  const result: Source = { text, declarations: [], classes: [] };
  const walk = (node: Node): void => {
    const loc = node.sourceCodeLocation;
    for (const attr of node.attrs ?? []) {
      const a = loc?.attrs?.[attr.name];
      if (!a || !['style', 'class'].includes(attr.name)) continue;
      const raw = text.slice(a.startOffset, a.endOffset);
      const equal = raw.indexOf('=');
      if (equal < 0) continue;
      let start = equal + 1;
      while (/\s/.test(raw[start] ?? '')) start++;
      if (raw[start] === '"' || raw[start] === "'") start++;
      const offset = a.startOffset + start;
      const end = /["']/.test(raw[start - 1] ?? '') ? raw.length - 1 : raw.length;
      const positions = decodedPositions(
        raw.slice(start, end),
        attr.value,
        offset,
        /&(?:#x[\da-f]+|#\d+|[a-z][\da-z]*);?|\r\n?/gi,
        (part, next) => {
          if (part.startsWith('\r')) return '\n';
          // An entity name without ; stays as written in an attribute when = or a letter or digit follows.
          const after = /^[=\da-z]$/i.test(next) ? next : '';
          const fragment = parseFragment('<p title="' + part + after + '"></p>') as Node;
          const value = fragment.childNodes?.[0]?.attrs?.[0]?.value ?? part + after;
          return value.slice(0, value.length - after.length);
        },
      );
      if (attr.name === 'class') result.classes.push({ text: attr.value, offset, positions });
      else {
        const declarations = cssDeclarations(`a{${attr.value}}`, -2).declarations;
        for (const declaration of declarations) {
          if (declaration.motion)
            declaration.motion.start =
              positions[declaration.motion.start] ?? offset + declaration.motion.start;
          declaration.positions = positions.slice(
            declaration.offset,
            declaration.offset + declaration.value.length,
          );
          declaration.offset = positions[declaration.offset] ?? offset + declaration.offset;
          result.declarations.push(declaration);
        }
      }
    }
    if (node.tagName === 'style' && loc?.startTag && loc.endTag) {
      const start = loc.startTag.endOffset;
      const css = cssDeclarations(text.slice(start, loc.endTag.startOffset), start);
      result.reducedMotion ||= css.reducedMotion;
      result.declarations.push(...css.declarations);
    }
    for (const child of [...(node.childNodes ?? []), ...(node.content?.childNodes ?? [])])
      walk(child);
  };
  walk(parse(text, { sourceCodeLocationInfo: true }) as Node);
  return result;
}
