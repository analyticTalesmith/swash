// From ../prism src/logic/render/detectors/textSize.ts at e84c223.
import { DEFAULT_ROOT_PX } from '../../rootSize';
import type { Snapshot, SnapshotElement } from '../../schemas/snapshot';
import { add, ancestors, empty, type Detection } from './shared';
/** On a flat layout for print (`data-flat`) nobody has a browser text size to set: words-hold-on-paper judges it. */
const printed = (e: SnapshotElement) => 'data-flat' in e.attributes;
export function textSize(snapshot: Snapshot, params: { minimumRem: number }): Detection {
  const out = empty();
  for (const e of snapshot) {
    if (
      !e.text ||
      ancestors(snapshot, e).some((a) => ['sup', 'sub', 'svg'].includes(a.tag) || printed(a))
    )
      continue;
    if (e.fontSize < params.minimumRem * DEFAULT_ROOT_PX)
      add(
        out,
        'text-size-relative',
        'computed-font-size',
        e,
        `${e.fontSize}px (${e.fontSize / DEFAULT_ROOT_PX}rem)`,
        `Text size is ${e.fontSize}px, below the minimum of ${params.minimumRem}rem.`,
        `Set this text to at least ${params.minimumRem}rem (${params.minimumRem * DEFAULT_ROOT_PX}px), from the type scale.`,
      );
  }
  return out;
}
