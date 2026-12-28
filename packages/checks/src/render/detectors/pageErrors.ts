// Swash's own, from the crash-check spike (G.8): a page that threw on load, and a chart
// that was meant to be drawn and has no marks in it.
import type { Snapshot, SnapshotElement } from '../../schemas/snapshot';
import { add, ancestors, empty, type Detection } from './shared';
import type { PageQuery } from './textOverlap';

const MARK_TAGS = [
  'rect',
  'path',
  'circle',
  'ellipse',
  'line',
  'polyline',
  'polygon',
  'text',
  'image',
  'use',
  'img',
  'canvas',
];
const THROW_FIX =
  'Open the console, fix the error (a top-level const or let named like a window global, such as top, name, status or parent, is a common cause), then check the page again.';

export function pageErrors(snapshot: Snapshot, page: PageQuery): Detection {
  const out = empty();
  const root = snapshot[0];
  if (root)
    for (const message of new Set(page.loadErrors()))
      add(
        out,
        'page-errors',
        'rendered-page-errors',
        root,
        `an error on load: ${message}`,
        `The page raised an error on load: ${message}`,
        THROW_FIX,
      );
  // Each mark or text marks every element above it once, so a chart is judged without a scan per chart.
  const marked = new Set<SnapshotElement>();
  for (const element of snapshot)
    if (MARK_TAGS.includes(element.tag) || element.text !== '')
      for (const a of ancestors(snapshot, element)) if (a !== element) marked.add(a);
  for (const [i, element] of snapshot.entries()) {
    const chart =
      element.tag === 'canvas' ||
      element.attributes['data-chart'] !== undefined ||
      (element.tag === 'svg' &&
        !ancestors(snapshot, element).some((a) => a !== element && a.tag === 'svg'));
    if (!chart) continue;
    const drawsNothing = element.tag === 'canvas' ? page.canvasBlank(i) : !marked.has(element);
    if (drawsNothing)
      add(
        out,
        'page-errors',
        'rendered-page-errors',
        element,
        `${['svg', 'canvas'].includes(element.tag) ? `an ${element.tag}` : 'a'} chart with no marks`,
        'The chart draws no marks, so nothing of it shows.',
        'Check the script that draws it for an error (see the console), or give it the data it draws from.',
      );
  }
  return out;
}
