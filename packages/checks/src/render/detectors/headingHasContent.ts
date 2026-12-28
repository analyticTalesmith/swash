// Swash's own, from plugin/scripts/design-check.js (design-check, accepted 2026-12-11): a heading with nothing
// under it.
import type { Snapshot, SnapshotElement } from '../../schemas/snapshot';
import { add, ancestors, empty, type Detection } from './shared';
import { IMAGE_TAGS, type PageQuery } from './textOverlap';

const SECTIONING = ['section', 'article', 'aside', 'nav', 'main', 'body', 'dialog'];
const DEFAULT_ARIA_LEVEL = 2;

function headingLevel(e: SnapshotElement): number {
  const tag = /^h([1-6])$/.exec(e.tag);
  if (tag) return Number(tag[1]);
  return e.attributes.role === 'heading'
    ? Number(e.attributes['aria-level'] ?? DEFAULT_ARIA_LEVEL)
    : 0;
}

const isAncestor = (snapshot: Snapshot, a: SnapshotElement, b: SnapshotElement) =>
  a !== b && ancestors(snapshot, b).includes(a);

const isContent = (e: SnapshotElement) =>
  !!e.text ||
  IMAGE_TAGS.includes(e.tag) ||
  ['input', 'button', 'select', 'textarea', 'table', 'iframe'].includes(e.tag) ||
  /url\(/.test(e.backgroundImage);

// A tile (an article or a list item) may put its image first and its title last; that title names the tile, it
// heads nothing (owner, 2026-12-12). Called only for a heading with nothing after it, so the heading closes it.
function closesTile(snapshot: Snapshot, heading: SnapshotElement, index: number): boolean {
  const tile = ancestors(snapshot, heading).find(
    (a) => a !== heading && ['article', 'li'].includes(a.tag),
  );
  return (
    !!tile &&
    snapshot
      .slice(0, index)
      .some(
        (e) => isAncestor(snapshot, tile, e) && !isAncestor(snapshot, e, heading) && isContent(e),
      )
  );
}

// A heading owns what follows it in its section, up to the next heading of the same or a higher rank.
export function headingHasContent(snapshot: Snapshot, page: PageQuery): Detection {
  const out = empty();
  for (const [i, heading] of snapshot.entries()) {
    const level = headingLevel(heading);
    if (!level) continue;
    const section = ancestors(snapshot, heading).find(
      (a) => a !== heading && SECTIONING.includes(a.tag),
    );
    let found = false;
    for (const next of snapshot.slice(i + 1)) {
      if (isAncestor(snapshot, heading, next)) continue;
      if (section && !isAncestor(snapshot, section, next)) break;
      const nextLevel = headingLevel(next);
      if (nextLevel && nextLevel <= level) break;
      // A lower-ranked heading opens a subsection, which is content of this one.
      if (nextLevel || isContent(next)) {
        found = true;
        break;
      }
    }
    if (!found && !closesTile(snapshot, heading, i))
      add(
        out,
        'heading-has-content',
        'rendered-heading-content',
        heading,
        'nothing follows it in its section',
        `The heading "${page.textOf(i)}" has nothing under it.`,
        "Put the section's content under this heading, or remove the heading until there is content.",
      );
  }
  return out;
}
