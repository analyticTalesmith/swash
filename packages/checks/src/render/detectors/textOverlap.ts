// Swash's own, from plugin/scripts/design-check.js (design-check, accepted 2026-12-11): text that runs into
// other text or across the edge of an image.
import type { Snapshot, SnapshotElement } from '../../schemas/snapshot';
import { add, ancestors, empty, type Detection } from './shared';

export type Box = { x: number; y: number; width: number; height: number };

/** What only the live page can answer: the collected elements under a point, topmost first, by index. */
export interface PageQuery {
  stackAt(x: number, y: number): number[];
  /** All the text an element holds, its descendants' included. */
  textOf(index: number): string;
  /** The errors the page raised while it loaded, as a runner recorded them before the page's own scripts ran. */
  loadErrors(): string[];
  /** Whether the canvas at this index has drawn nothing (a canvas that can't be read counts as drawn). */
  canvasBlank(index: number): boolean;
}

export const IMAGE_TAGS = ['img', 'svg', 'video', 'canvas', 'picture'];
const isAncestor = (snapshot: Snapshot, a: SnapshotElement, b: SnapshotElement) =>
  a !== b && ancestors(snapshot, b).includes(a);

export function intersection(a: Box, b: Box): Box | null {
  const width = Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x);
  const height = Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y);
  return width > 0 && height > 0
    ? { x: Math.max(a.x, b.x), y: Math.max(a.y, b.y), width, height }
    : null;
}

// A line's client rect is the font's whole ascent and descent, taller than the glyphs, so text set tight
// (leading-none) overlaps its neighbour's rect without any glyph touching. Each line is cut to its em box (the
// font size, centred), and a collision must cover `overlapShare` of the shorter one and `minimumOverlapPx` across.
export interface OverlapParams {
  overlapShare: number;
  minimumOverlapPx: number;
}
export const emBoxes = (e: SnapshotElement): Box[] =>
  (e.textLines ?? []).map((line) => {
    const trim = Math.max(0, (line.height - e.fontSize) / 2);
    return { x: line.x, y: line.y + trim, width: line.width, height: line.height - 2 * trim };
  });

// Is the lower element hidden at this point by an opaque layer drawn between the two (a dialog, a sticky
// header)? Then the two never show together. The upper text's own background doesn't count: a badge with a
// fill set over a title still collides with it. Only what is drawn on top counts, so it asks the page's hit
// testing. A point off the screen can't be asked, so it counts as not covered.
function covered(
  snapshot: Snapshot,
  page: PageQuery,
  lower: SnapshotElement,
  upper: SnapshotElement,
  point: { x: number; y: number },
): boolean {
  const stack = page.stackAt(point.x, point.y).map((index) => snapshot[index]);
  // Hit testing passes through an element with pointer-events: none (shadcn's button icons), so it is found at
  // its nearest ancestor in the stack. That ancestor is drawn under it, so it can hide the other element too.
  const at = (element: SnapshotElement) => {
    const node = ancestors(snapshot, element).find((candidate) => stack.includes(candidate));
    return node ? { index: stack.indexOf(node), self: node === element } : null;
  };
  const lowerAt = at(lower);
  const upperAt = at(upper);
  if (!lowerAt || !upperAt) return false;
  const [top, bottom] = lowerAt.index > upperAt.index ? [upperAt, lowerAt] : [lowerAt, upperAt];
  const bottomElement = bottom === lowerAt ? lower : upper;
  return stack
    .slice(top.self ? top.index + 1 : top.index, bottom.index)
    .some(
      (layer) =>
        layer !== undefined &&
        !isAncestor(snapshot, layer, bottomElement) &&
        (layer.backgroundColor.a >= 1 || layer.backgroundImage !== 'none'),
    );
}

export function textOverlap(
  snapshot: Snapshot,
  page: PageQuery,
  { overlapShare, minimumOverlapPx }: OverlapParams,
): Detection {
  const out = empty();
  const rule = 'text-overlap';
  const detector = 'rendered-text-overlap';
  const texts = snapshot.filter((e) => e.textLines?.length && e.textBounds);
  const lines = new Map(texts.map((e) => [e, emBoxes(e)]));
  const images = snapshot.filter((e) => IMAGE_TAGS.includes(e.tag) && !texts.includes(e));
  const reported = new Set<string>();
  const collides = (line: Box, rect: Box) => {
    const hit = intersection(line, rect);
    if (!hit || hit.width < minimumOverlapPx) return null;
    return hit.height >= overlapShare * Math.min(line.height, rect.height) ? hit : null;
  };
  const centre = (r: Box) => ({ x: r.x + r.width / 2, y: r.y + r.height / 2 });
  for (const [i, a] of texts.entries()) {
    for (const b of texts.slice(i + 1)) {
      if (!a.textBounds || !b.textBounds || !intersection(a.textBounds, b.textBounds)) continue;
      const hit = (lines.get(a) ?? [])
        .flatMap((line) => (lines.get(b) ?? []).map((other) => collides(line, other)))
        .find((found) => found !== null);
      if (!hit || covered(snapshot, page, a, b, centre(hit))) continue;
      reported.add(a.selector);
      add(
        out,
        rule,
        detector,
        a,
        `overlaps the text of ${b.selector}`,
        `Text runs into the text of ${b.selector}.`,
        'Give each its own space: remove the negative margin, offset or absolute position that stacks them.',
      );
    }
    if (reported.has(a.selector)) continue;
    for (const image of images) {
      // Text set wholly inside an image is a caption or a hero over its backdrop, which the contrast rule
      // reports as unverified; a collision is text that runs across the image's edge.
      const across = (lines.get(a) ?? []).filter((line) => intersection(line, image.box));
      const inside = (line: Box) =>
        line.x >= image.box.x &&
        line.y >= image.box.y &&
        line.x + line.width <= image.box.x + image.box.width &&
        line.y + line.height <= image.box.y + image.box.height;
      const hit = across.map((line) => collides(line, image.box)).find((found) => found !== null);
      if (!hit || across.every(inside) || covered(snapshot, page, a, image, centre(hit))) continue;
      reported.add(a.selector);
      add(
        out,
        rule,
        detector,
        a,
        `runs into the image ${image.selector}`,
        `Text runs across the edge of the image ${image.selector}.`,
        'Give the text and the image their own space, or set the text wholly on the image with a scrim behind it.',
      );
      break;
    }
  }
  return out;
}
