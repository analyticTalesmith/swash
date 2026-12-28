// From ../prism src/logic/render/detectors/contentOverflow.ts at e84c223.
import type { Snapshot } from '../../schemas/snapshot';
import { add, ancestors, empty, type Detection } from './shared';

export function contentOverflow(snapshot: Snapshot, width: number): Detection {
  const out = empty();
  const root = snapshot.find((element) => element.tag === 'html');
  if (root?.scroll && root.client && root.scroll.width > root.client.width) {
    const message = `the page is wider than the screen at ${width}px`;
    add(
      out,
      'content-fits',
      'rendered-content-overflow',
      { ...root, selector: 'html' },
      message,
      message,
      'Find what is wider than the screen and let it wrap, shrink or scroll inside its own box.',
    );
  }
  const reported = new Set<string>();
  for (const element of snapshot) {
    if (!element.text || element.textOverflow === 'ellipsis') continue;
    for (const clip of ancestors(snapshot, element)) {
      if (!clip.scroll || !clip.client || clip.box.width <= 1 || clip.box.height <= 1) continue;
      const clipsX = clip.overflowX === 'hidden' || clip.overflowX === 'clip';
      const clipsY = clip.overflowY === 'hidden' || clip.overflowY === 'clip';
      const crosses = (box: typeof element.box) => ({
        x: box.x < clip.box.x || box.x + box.width > clip.box.x + clip.box.width,
        y: box.y < clip.box.y || box.y + box.height > clip.box.y + clip.box.height,
      });
      const boxCrosses = crosses(element.box);
      const textCrosses = element.textBounds ? crosses(element.textBounds) : boxCrosses;
      const crossesX = clip === element || boxCrosses.x || textCrosses.x;
      const crossesY = clip === element || boxCrosses.y || textCrosses.y;
      if (
        ((clipsX && clip.scroll.width > clip.client.width && crossesX) ||
          (clipsY && clip.scroll.height > clip.client.height && crossesY)) &&
        !reported.has(clip.selector)
      ) {
        reported.add(clip.selector);
        add(
          out,
          'content-fits',
          'rendered-content-overflow',
          clip,
          'cuts off its content',
          'cuts off its content',
          'Let the box grow with its content or wrap the text; truncate only on purpose, with an ellipsis.',
        );
      }
    }
  }
  return out;
}
