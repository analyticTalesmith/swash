// From ../prism src/logic/checks/staticTells.ts at e84c223.
import { parse } from 'parse5';
import postcss, { type Container } from 'postcss';
import { position } from '../data/sourceCss';
import type { Finding } from '../schemas/finding';
import type { Rule } from '@swash/design';
import { budgetFindings, type Occurrence } from './budget';

type HtmlNode = {
  tagName?: string;
  value?: string;
  attrs?: { name: string; value: string }[];
  childNodes?: HtmlNode[];
  content?: HtmlNode;
  sourceCodeLocation?: {
    startOffset: number;
    startTag?: { endOffset: number };
    endTag?: { startOffset: number };
  };
};
const inline = new Set(['span', 'strong', 'em', 'b', 'i', 'small', 'abbr', 'time', 'code']);
const inlineOnly = (node: HtmlNode): boolean =>
  (node.childNodes ?? []).every(
    (child) => (!child.tagName || inline.has(child.tagName)) && inlineOnly(child),
  );
const sections = new Set(['section', 'article', 'header', 'footer', 'main']);
const heading = (node: HtmlNode): boolean => /^h[1-6]$/.test(node.tagName ?? '');
const textOf = (node: HtmlNode): string =>
  node.value ?? (node.childNodes ?? []).map(textOf).join('');

function gradient(container: Container): boolean {
  const matches = new Set<string>();
  container.each((node) => {
    if (node.type !== 'decl') return;
    const property = node.prop.toLowerCase();
    if (
      ['background-clip', '-webkit-background-clip'].includes(property) &&
      /^text$/i.test(node.value.trim())
    )
      matches.add('clip');
    if (
      ['background', 'background-image'].includes(property) &&
      /(?:^|[^\w-])[\w-]*gradient\s*\(/i.test(node.value)
    )
      matches.add('background');
  });
  return matches.has('clip') && matches.has('background');
}

export function staticTells(
  text: string,
  file: string,
  format: string,
  rule: Rule,
  id: string,
): Finding[] {
  const found: { offset: number; observed: string; section?: string }[] = [];
  const addCss = (css: string, base: number): void => {
    const root = postcss.parse(css);
    root.walkRules((item) => {
      if (gradient(item))
        found.push({ offset: base + (item.source?.start?.offset ?? 0), observed: item.selector });
    });
  };
  if (format === 'css') addCss(text, 0);
  else {
    const walk = (node: HtmlNode, ancestors: HtmlNode[], section?: string): void => {
      const children = node.childNodes ?? [];
      for (const [index, child] of children.entries()) {
        const offset = child.sourceCodeLocation?.startOffset;
        const next = children.slice(index + 1).find((item) => item.tagName);
        const childSection =
          sections.has(node.tagName ?? '') && child.tagName && offset !== undefined
            ? String(offset)
            : section;
        if (child.tagName && offset !== undefined) {
          const content = textOf(child).trim();
          const occurrence = { offset, observed: content, section: childSection };
          if (
            id === 'html-eyebrow' &&
            next &&
            heading(next) &&
            !heading(child) &&
            inlineOnly(child) &&
            content !== '' &&
            content.split(/\s+/).length <= (rule.record.params.maximumWords as number)
          )
            found.push(occurrence);
          if (
            id === 'html-number-label' &&
            next &&
            heading(next) &&
            !ancestors.some((item) => item.tagName === 'ol') &&
            node.tagName !== 'ol' &&
            /^(?:(?:No\.\s*|#)\s*)?\d+\.?$/i.test(content)
          )
            found.push(occurrence);
          if (id === 'css-gradient-text') {
            const attrs = new Map((child.attrs ?? []).map((attr) => [attr.name, attr.value]));
            const classes = (attrs.get('class') ?? '').split(/\s+/);
            const tailwind =
              classes.includes('bg-clip-text') &&
              classes.some(
                (name) => name.startsWith('bg-gradient-') || name.startsWith('bg-linear-'),
              );
            const style = attrs.get('style');
            if (
              tailwind ||
              (style !== undefined && gradient(postcss.parse(`a{${style}}`).first as Container))
            )
              found.push(occurrence);
            if (
              child.tagName === 'style' &&
              child.sourceCodeLocation?.startTag &&
              child.sourceCodeLocation.endTag
            ) {
              const start = child.sourceCodeLocation.startTag.endOffset;
              addCss(text.slice(start, child.sourceCodeLocation.endTag.startOffset), start);
            }
          }
        }
        walk(child, [...ancestors, node], childSection);
        if (child.content) walk(child.content, [...ancestors, node, child], childSection);
      }
    };
    walk(parse(text, { sourceCodeLocationInfo: true }) as HtmlNode, []);
  }
  const occurrences: Occurrence[] = found
    .sort((a, b) => a.offset - b.offset)
    .map((item) => ({
      location: { file, ...position(text, item.offset) },
      observed: item.observed,
      section: item.section,
    }));
  const noun: readonly [string, string] =
    id === 'html-eyebrow'
      ? ['eyebrow', 'eyebrows']
      : id === 'html-number-label'
        ? ['number label', 'number labels']
        : ['gradient text', 'gradient texts'];
  return budgetFindings(rule, id, noun, occurrences);
}
