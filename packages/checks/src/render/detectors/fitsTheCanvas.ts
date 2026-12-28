// Swash's own (medium-canvases): on a fixed canvas (a slide, a social image) the artifact is the canvas, so nothing
// may scroll past it or spill outside the slide that holds it.
import type { Snapshot, SnapshotElement } from '../../schemas/snapshot';
import { add, ancestors, empty, type Detection } from './shared';

export interface FitsParams {
  /** The fixed canvases of every medium, from the medium entries. */
  canvases: { width: number; height: number }[];
}
// Sub-pixel layout rounds, so a box that is a pixel out is not spilling.
const SLACK = 1;

const isSlide = (e: SnapshotElement, canvas: FitsParams['canvases'][number]) =>
  !['html', 'body'].includes(e.tag) &&
  Math.abs(e.box.width - canvas.width) <= SLACK &&
  Math.abs(e.box.height - canvas.height) <= SLACK;

export function fitsTheCanvas(
  snapshot: Snapshot,
  params: FitsParams,
  width: number,
  /** Absent when the caller did not say the viewport height: no canvas matches, so nothing is judged. */
  height: number | undefined,
): Detection {
  const out = empty();
  const canvas = params.canvases.find((c) => c.width === width && c.height === height);
  if (!canvas) return out;
  const slides = snapshot.filter((e) => isSlide(e, canvas));
  for (const slide of slides) {
    const spills = snapshot.some((e) => {
      if (e === slide || !e.text || !ancestors(snapshot, e).includes(slide)) return false;
      const box = e.textBounds ?? e.box;
      return (
        box.x < slide.box.x - SLACK ||
        box.y < slide.box.y - SLACK ||
        box.x + box.width > slide.box.x + slide.box.width + SLACK ||
        box.y + box.height > slide.box.y + slide.box.height + SLACK
      );
    });
    if (spills)
      add(
        out,
        'fits-the-canvas',
        'rendered-fits-canvas',
        slide,
        'content runs past the canvas',
        "This slide's content runs past the edge of its canvas.",
        'Cut the content, shrink it or split it over another slide so it all sits inside the canvas.',
      );
  }
  const root = snapshot.find((e) => e.tag === 'html');
  // With no slide of the canvas's size, the page itself is the canvas and must not scroll.
  if (
    !slides.length &&
    root?.scroll &&
    (root.scroll.height > canvas.height + SLACK || root.scroll.width > width + SLACK)
  )
    add(
      out,
      'fits-the-canvas',
      'rendered-fits-canvas',
      { ...root, selector: 'html' },
      'the page scrolls past its canvas',
      'The page is larger than its canvas, so it scrolls.',
      'Size the artifact to the canvas and cut or shrink what does not fit; a fixed canvas never scrolls.',
    );
  return out;
}
