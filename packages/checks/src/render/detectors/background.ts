// From ../prism src/logic/render/detectors/background.ts at e84c223.
import type { Colour, Snapshot, SnapshotElement } from '../../schemas/snapshot';
import { ancestors } from './shared';
const WHITE: Colour = { r: 255, g: 255, b: 255, a: 1 };
export function over(top: Colour, bottom: Colour): Colour {
  return {
    r: top.r * top.a + bottom.r * (1 - top.a),
    g: top.g * top.a + bottom.g * (1 - top.a),
    b: top.b * top.a + bottom.b * (1 - top.a),
    a: 1,
  };
}
export function background(
  snapshot: Snapshot,
  element: SnapshotElement,
): { colour: Colour } | { reason: string } {
  const chain = ancestors(snapshot, element);
  // The real picture decides the contrast of text set over a placeholder, so it is never a pass (the artifact
  // contract's placeholder images, Swash's own).
  if (chain.some((e) => 'data-swash-placeholder' in e.attributes))
    return { reason: 'background is a placeholder for a picture still to come' };
  if (chain.some((e) => e.opacity < 1)) return { reason: 'element or an ancestor is translucent' };
  const layers: Colour[] = [];
  for (const e of chain) {
    if (e.backgroundImage !== 'none') return { reason: 'background is an image or gradient' };
    layers.push(e.backgroundColor);
    if (e.backgroundColor.a >= 1) break;
  }
  return { colour: layers.reverse().reduce((base, layer) => over(layer, base), WHITE) };
}
