// From ../prism src/logic/board/review.ts at e84c223.
import { BOARD_HEADER } from '@swash/design';
import { rebaseHtml } from './rebase';

/** The review copy of an artifact in design/work/, with its addresses made to work from design/board/review/. */
export function review(html: string, id: string, panel: string): string {
  return reviewCopy(rebaseHtml(html, `../../work/${id}/`), id, panel);
}

/** A page with the review panel, under the header. `name` is what the panel calls it in the notes it saves. */
export function reviewCopy(html: string, name: string, panel: string): string {
  const escaped = name
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
  const asset = panel.replace('__SWASH_ARTIFACT__', () => escaped);
  return `${BOARD_HEADER}\n${beforeBody(html, asset)}`;
}

/** The page with `asset` added just before `</body>`, or at the end when there is none. */
export function beforeBody(html: string, asset: string): string {
  const close = /<\/body\s*>/i.exec(html);
  return close ? html.slice(0, close.index) + asset + html.slice(close.index) : html + asset;
}
