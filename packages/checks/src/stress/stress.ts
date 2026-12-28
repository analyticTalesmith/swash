// From ../prism src/logic/stress/stress.ts at e84c223.
import { parse } from 'parse5';

export type StressCase = 'long' | 'empty' | 'translated' | 'rtl';
export type StressParams = {
  longFactor: number;
  longWordCharacters: number;
  translationFactor: number;
};
type Place = { startOffset: number; endOffset: number };
type Node = {
  nodeName: string;
  value?: string;
  attrs?: { name: string; value: string }[];
  childNodes?: Node[];
  sourceCodeLocation?: Place & { startTag?: Place; attrs?: Record<string, Place> };
};
type Edit = { start: number; end: number; text: string };
const WORDS = ['garden', 'window', 'morning', 'people', 'letter', 'journey'];
const ACCENTS =
  '\u00e1\u0180\u00e7\u010f\u00e9\u0192\u011f\u0125\u00ed\u0135\u0137\u013a\u1e3f\u0144\u00f3\u1e55\u024b\u0155\u015b\u0165\u00fa\u1e7d\u1e83\u1e8b\u00fd\u017a';
const EXCLUDED = new Set(['script', 'style', 'svg', 'code', 'pre', 'template']);

/** Transform only located text and selected attributes; random choices come from the caller. */
export function stress(
  html: string,
  kind: StressCase,
  params: StressParams,
  random: () => number,
): string {
  const edits: Edit[] = [];
  const draw = (items: string): string => items[Math.floor(random() * items.length)] ?? '';
  const visit = (node: Node, body = false, excluded = false, sample = false) => {
    const place = node.sourceCodeLocation;
    const attrs = node.attrs ?? [];
    const inside = body || node.nodeName === 'body';
    const skip = excluded || EXCLUDED.has(node.nodeName);
    const marked = sample || attrs.some((a) => a.name === 'data-swash-sample');
    if (kind === 'rtl' && node.nodeName === 'html' && place?.startTag) {
      let missing = '';
      for (const [name, value] of [
        ['dir', 'rtl'],
        ['lang', 'ar'],
      ]) {
        const attr = place.attrs?.[name ?? ''];
        if (attr)
          edits.push({ start: attr.startOffset, end: attr.endOffset, text: `${name}="${value}"` });
        else missing += ` ${name}="${value}"`;
      }
      if (missing)
        edits.push({
          start: place.startTag.endOffset - 1,
          end: place.startTag.endOffset - 1,
          text: missing,
        });
    }
    if (
      kind === 'empty' &&
      inside &&
      !skip &&
      (node.nodeName === 'input' || node.nodeName === 'textarea')
    ) {
      const attr = place?.attrs?.value;
      if (attr) edits.push({ start: attr.startOffset, end: attr.endOffset, text: 'value=""' });
    }
    if (
      inside &&
      !skip &&
      node.nodeName === '#text' &&
      place &&
      node.value &&
      (/\S/.test(node.value) || (kind === 'empty' && nodeParentTextarea))
    ) {
      let text = node.value;
      if (kind === 'empty' && (marked || nodeParentTextarea)) text = '';
      if (kind === 'long') {
        const target = text.length * params.longFactor;
        const last = Array.from({ length: params.longWordCharacters }, () =>
          draw('abcdefghijklmnopqrstuvwxyz'),
        ).join('');
        while (text.length + last.length + 1 < target)
          text += ` ${WORDS[Math.floor(random() * WORDS.length)] ?? ''}`;
        text += ` ${last}`;
      }
      if (kind === 'translated') {
        const target = text.length * params.translationFactor;
        text = text.replace(/[a-z]/gi, (letter) => {
          const accent = ACCENTS[letter.toLowerCase().charCodeAt(0) - 'a'.charCodeAt(0)] ?? letter;
          return letter === letter.toUpperCase() ? accent.toUpperCase() : accent;
        });
        while (text.length < target) text += draw(ACCENTS);
        text = `[${text}]`;
      }
      if (text !== node.value)
        edits.push({
          start: place.startOffset,
          end: place.endOffset,
          text: text.replace(/&/g, '&amp;').replace(/</g, '&lt;'),
        });
    }
    const previous = nodeParentTextarea;
    nodeParentTextarea = node.nodeName === 'textarea';
    for (const child of node.childNodes ?? []) visit(child, inside, skip, marked);
    nodeParentTextarea = previous;
  };
  let nodeParentTextarea = false;
  visit(parse(html, { sourceCodeLocationInfo: true }) as Node);
  let result = html;
  for (const edit of edits.sort((a, b) => b.start - a.start))
    result = result.slice(0, edit.start) + edit.text + result.slice(edit.end);
  return result;
}

export function hasEmptyTargets(html: string): boolean {
  const visit = (node: Node): boolean =>
    node.nodeName === 'input' ||
    node.nodeName === 'textarea' ||
    (node.attrs ?? []).some((a) => a.name === 'data-swash-sample') ||
    (node.childNodes ?? []).some(visit);
  return visit(parse(html) as Node);
}
