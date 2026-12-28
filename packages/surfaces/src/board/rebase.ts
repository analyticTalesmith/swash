// From ../prism src/logic/board/rebase.ts at e84c223.
import { parse } from 'parse5';

type Node = {
  tagName?: string;
  attrs?: { name: string; value: string }[];
  childNodes?: Node[];
  content?: Node;
  sourceCodeLocation?: {
    startOffset: number;
    endOffset: number;
    attrs?: Record<string, { startOffset: number; endOffset: number } | undefined>;
  };
};

const REWRITTEN = new Set(['href', 'src', 'poster', 'srcset']);

/**
 * Prefix each relative href, src, poster and srcset address with `prefix`, and each one its styles name (url() and
 * @import), changing nothing else in the text.
 */
export function rebaseHtml(html: string, prefix: string): string {
  const edits: { start: number; end: number; text: string }[] = [];
  const visit = (node: Node) => {
    for (const attr of node.attrs ?? []) {
      const place = node.sourceCodeLocation?.attrs?.[attr.name];
      if (!(REWRITTEN.has(attr.name) || attr.name === 'style') || !place) continue;
      const value =
        attr.name === 'style'
          ? rebaseCss(attr.value, prefix)
          : attr.name === 'srcset' && !/data:/i.test(attr.value)
            ? attr.value
                .split(',')
                .map((part) =>
                  part.replace(
                    /^(\s*)(\S+)/,
                    (_, space: string, url: string) =>
                      space + (isRelative(url) ? prefix + url : url),
                  ),
                )
                .join(',')
            : isRelative(attr.value)
              ? prefix + attr.value
              : attr.value;
      if (value === attr.value) continue;
      edits.push({
        start: place.startOffset,
        end: place.endOffset,
        text: `${attr.name}="${value.replace(/&/g, '&amp;').replace(/"/g, '&quot;')}"`,
      });
    }
    const sheet = node.tagName === 'style' ? node.childNodes?.[0]?.sourceCodeLocation : undefined;
    if (sheet) {
      const css = html.slice(sheet.startOffset, sheet.endOffset);
      const text = rebaseCss(css, prefix);
      if (text !== css) edits.push({ start: sheet.startOffset, end: sheet.endOffset, text });
    }
    for (const child of [...(node.childNodes ?? []), ...(node.content?.childNodes ?? [])])
      visit(child);
  };
  visit(parse(html, { sourceCodeLocationInfo: true }) as Node);
  let result = html;
  for (const edit of edits.sort((a, b) => b.start - a.start))
    result = result.slice(0, edit.start) + edit.text + result.slice(edit.end);
  return result;
}

function rebaseCss(css: string, prefix: string): string {
  return css.replace(
    /(url\(\s*["']?|@import\s+["'])([^"')\s]+)/gi,
    (all, before: string, url: string) => (isRelative(url) ? before + prefix + url : all),
  );
}

function isRelative(value: string): boolean {
  const trimmed = value.trim();
  return trimmed !== '' && !/^(?:[a-z][a-z\d+.-]*:|\/|#|\?)/i.test(trimmed);
}
