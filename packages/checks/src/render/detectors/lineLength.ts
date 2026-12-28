// From ../prism src/logic/render/detectors/lineLength.ts at e84c223.
import type { Snapshot } from '../../schemas/snapshot';
import { add, empty, type Detection } from './shared';
export function lineLength(snapshot: Snapshot, params: { maximumCharacters: number }): Detection {
  const out = empty();
  for (const e of snapshot) {
    if (!e.text || !e.wraps || e.averageCharacterWidth <= 0) continue;
    const count = Math.round(
      (e.box.width -
        e.padding.left -
        e.padding.right -
        e.border.left.width -
        e.border.right.width) /
        e.averageCharacterWidth,
    );
    if (count > params.maximumCharacters)
      add(
        out,
        'line-length-maximum',
        'rendered-line-length',
        e,
        `about ${count} characters a line`,
        `Line length is about ${count} characters, above the maximum of ${params.maximumCharacters}.`,
        `Narrow the text's measure (a max-width of about 65ch) so lines stay under ${params.maximumCharacters} characters.`,
      );
  }
  return out;
}
