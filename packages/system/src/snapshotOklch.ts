// From ../prism src/data/snapshotOklch.ts at e84c223.
import type { Colour } from '@swash/checks';
import { oklch } from 'culori';

/** A rendered colour (0 to 255 per channel) as OKLCH. */
export function snapshotOklch(colour: Colour) {
  return oklch({ mode: 'rgb', r: colour.r / 255, g: colour.g / 255, b: colour.b / 255 });
}
