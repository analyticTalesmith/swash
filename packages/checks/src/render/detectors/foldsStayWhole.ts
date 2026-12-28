// Swash's own (printed-brand-pieces): a cut drawn over a fold takes the flap off the box. The marks it reads are those of
// wordsOnPaper.ts. A cut may meet a fold or cross it; it may not run along it.
import type { Snapshot } from '../../schemas/snapshot';
import { add, empty, type Detection } from './shared';
import { gapToLines, gapToPoint, linesOn, SLACK } from './wordsOnPaper';

export interface FoldParams {
  apartIn: number;
  alongIn: number;
}
type Point = { x: number; y: number };

export function foldsStayWhole(snapshot: Snapshot, params: FoldParams): Detection {
  const out = empty();
  for (const flat of snapshot.filter((e) => 'data-flat' in e.attributes)) {
    const { inch, cuts, folds, panels } = linesOn(snapshot, flat);
    // With no size or no lines showing, words-hold-on-paper already says that nothing was measured.
    if (!(inch > 0) || !cuts.length) continue;
    const apart = params.apartIn * inch + SLACK;
    for (const fold of folds) {
      if (!fold.points) {
        out.unverified.push({
          ruleId: 'folds-stay-whole',
          selector: fold.selector,
          reason: 'Only a fold drawn as an SVG line or path is measured against the cuts.',
        });
        continue;
      }
      const onCut = fold.points.filter(
        (point) => gapToLines([{ ...point, width: 0, height: 0 }], cuts) <= apart,
      );
      // The points lie evenly along the fold, a step apart, so the steps between neighbors add up to the length cut.
      const step = distance(fold.points[0], fold.points[1]);
      const along = onCut
        .slice(1)
        .map((point, i) => distance(onCut[i], point))
        .filter((length) => length <= step + SLACK)
        .reduce((sum, length) => sum + length, 0);
      if (along < params.alongIn * inch) continue;
      const middle = onCut[Math.floor(onCut.length / 2)];
      const beside = panels.filter((p) => middle && gapToPoint(p.box, middle) <= apart);
      const names = beside.map((p) => p.attributes['data-panel']).join(' and ');
      add(
        out,
        'folds-stay-whole',
        'rendered-folds-stay-whole',
        fold,
        `a cut runs along a fold for ${Number((along / inch).toFixed(1))} in${names ? `, at ${names}` : ''}`,
        'A cut is drawn along a fold, so the cutter would take that flap off.',
        'End the cut where the fold starts: a flap is cut on its free sides only.',
      );
    }
  }
  return out;
}

function distance(a?: Point, b?: Point): number {
  return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
}
