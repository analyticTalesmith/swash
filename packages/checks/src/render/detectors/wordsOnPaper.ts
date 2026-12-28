// Swash's own (printed-brand-pieces): a printed piece says where it is cut and folded, and its words are held clear of
// those lines and to a size paper can hold. A page marks its flat layout `data-flat="<width>x<height>"` in inches, each
// face `data-panel="<name>"`, and the lines `data-cut` and `data-fold`; a page with no flat layout is not held to it.
import type { Snapshot, SnapshotElement } from '../../schemas/snapshot';
import { add, ancestors, empty, type Detection } from './shared';

export interface PaperParams {
  cutClearanceIn: number;
  foldClearanceIn: number;
  minimumPt: number;
}
type Box = SnapshotElement['box'];

const PX_PER_INCH = 96;
const POINTS_PER_INCH = 72;
// Layout and the points sampled along a line both round, so a word a pixel over its margin is on it.
export const SLACK = 1;

/** The gap between a box and a point; 0 when the point is in it. */
export function gapToPoint(box: Box, { x, y }: { x: number; y: number }): number {
  return Math.hypot(
    Math.max(box.x - x, 0, x - box.x - box.width),
    Math.max(box.y - y, 0, y - box.y - box.height),
  );
}

/** The gap between a box and the edges of another, from either side of them; 0 when it crosses one. */
function gapToEdges(box: Box, edges: Box): number {
  const inside = Math.min(
    box.x - edges.x,
    box.y - edges.y,
    edges.x + edges.width - box.x - box.width,
    edges.y + edges.height - box.y - box.height,
  );
  if (inside >= 0) return inside;
  return Math.hypot(
    Math.max(edges.x - box.x - box.width, 0, box.x - edges.x - edges.width),
    Math.max(edges.y - box.y - box.height, 0, box.y - edges.y - edges.height),
  );
}

/** The gap between words and the nearest of the lines, which are drawn paths or the edges of an HTML element. */
export function gapToLines(words: readonly Box[], lines: readonly SnapshotElement[]): number {
  return Math.min(
    ...words.flatMap((box) =>
      lines.flatMap((line) =>
        line.points
          ? line.points.map((point) => gapToPoint(box, point))
          : [gapToEdges(box, line.box)],
      ),
    ),
  );
}

/** A flat layout's lines and panels, and how many pixels an inch of it takes: the page may show it at any size. */
export function linesOn(snapshot: Snapshot, flat: SnapshotElement) {
  const inside = snapshot.filter((e) => e !== flat && ancestors(snapshot, e).includes(flat));
  const lines = (name: string) =>
    // A group holds lines and is not one: its own box is no cut.
    inside.filter((e) => name in e.attributes && e.tag !== 'g');
  return {
    inside,
    inch: flat.box.width / parseFloat(flat.attributes['data-flat'] ?? ''),
    cuts: lines('data-cut'),
    folds: lines('data-fold'),
    panels: [flat, ...inside].filter((e) => 'data-panel' in e.attributes),
  };
}

export function wordsOnPaper(snapshot: Snapshot, params: PaperParams): Detection {
  const out = empty();
  for (const flat of snapshot.filter((e) => 'data-flat' in e.attributes)) {
    const { inside, inch, cuts, folds, panels } = linesOn(snapshot, flat);
    const sized = inch > 0 && Number.isFinite(inch);
    if (!sized || (!cuts.length && !folds.length)) {
      out.unverified.push({
        ruleId: 'words-hold-on-paper',
        selector: flat.selector,
        reason: !sized
          ? 'data-flat does not say the layout\'s size in inches, such as data-flat="10x6".'
          : 'No data-cut or data-fold line is showing in the layout, so no word was judged against one.',
      });
      continue;
    }
    for (const e of inside) {
      const words = e.textLines ?? [];
      const above = ancestors(snapshot, e);
      if (!e.text || !words.length || above.some((a) => 'data-dieline' in a.attributes)) continue;
      const bounds = e.textBounds ?? e.box;
      const middle = { x: bounds.x + bounds.width / 2, y: bounds.y + bounds.height / 2 };
      const panel =
        above.find((a) => 'data-panel' in a.attributes) ??
        panels.find((p) => gapToPoint(p.box, middle) === 0);
      // Words beside the piece, such as a sheet's own title, are not printed on it.
      if (panels.length && !panel) continue;
      const named = `"${e.text}"${panel ? ` on ${panel.attributes['data-panel']}` : ''}`;
      const report = (observed: string, message: string, fix: string) =>
        add(
          out,
          'words-hold-on-paper',
          'rendered-words-on-paper',
          e,
          `${named} ${observed}`,
          message,
          fix,
        );
      for (const [kind, drawn, clearance] of [
        ['cut', cuts, params.cutClearanceIn],
        ['fold', folds, params.foldClearanceIn],
      ] as const) {
        const gap = gapToLines(words, drawn);
        if (gap >= clearance * inch - SLACK) continue;
        const observed =
          gap === 0 ? `crosses a ${kind}` : `is ${(gap / inch).toFixed(2)} in from a ${kind}`;
        report(
          observed,
          `The words ${named} ${gap === 0 ? 'cross' : 'sit too near'} a ${kind}, which can wander from its line.`,
          `Move the words at least ${clearance} in from the ${kind}, or cut or shorten them until they fit their panel.`,
        );
      }
      // Text in a drawing is scaled by its viewBox, so its computed size is not its size on paper.
      if (above.some((a) => a.tag === 'svg')) {
        out.unverified.push({
          ruleId: 'words-hold-on-paper',
          selector: e.selector,
          reason:
            'Text in a drawing is scaled by its viewBox: measure its size on the printed page.',
        });
        continue;
      }
      const points = (e.fontSize * POINTS_PER_INCH) / PX_PER_INCH;
      if (points < params.minimumPt)
        report(
          `is ${Number(points.toFixed(1))} pt`,
          `The words ${named} are smaller than the ${params.minimumPt} pt paper can hold.`,
          `Set them at ${params.minimumPt} pt or more, and larger on rough or corrugated stock or light on dark.`,
        );
    }
  }
  return out;
}
