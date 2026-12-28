import { escape } from './escape';

/** A link target that is safe to follow: a web, mail or page address, or a path in the project. */
const SAFE_LINK = /^(?:https?:\/\/|mailto:|#|\.{0,2}\/(?!\/)|[\w.-]+(?:\/[\w.-]+)*$)/i;

/**
 * Text from the kit's own files with inline markdown shown as formatting: `code`, **strong**, _emphasis_ and
 * [links](address). Everything else is escaped, so no other markup gets through. Code is taken out first so its
 * contents are left as written.
 */
export function inline(text: string): string {
  // Code spans and links are set aside while emphasis is read, so `_` in an address or in code stays as written.
  const kept: string[] = [];
  const keep = (html: string) => `\u0000${kept.push(html) - 1}\u0000`;
  const html = escape(
    text
      .replaceAll('\u0000', '')
      .replace(/`([^`\n]+)`/g, (_, code: string) => keep(`<code>${code}</code>`)),
  )
    .replace(/\[([^\]\n]+)\]\(([^)\s]+)\)/g, (whole, label: string, href: string) =>
      SAFE_LINK.test(href.replaceAll('&amp;', '&'))
        ? keep(`<a href="${href}">${label}</a>`)
        : whole,
    )
    .replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[^\w*])[*_]([^*_\n]+)[*_](?![\w*])/g, '$1<em>$2</em>');
  // A link's label can itself hold a set-aside code span.
  const restore = (h: string): string =>
    h.replace(/\u0000(\d+)\u0000/g, (_, i: string) => restore(kept[Number(i)] ?? ''));
  return restore(html);
}
