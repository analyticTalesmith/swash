// Swash's own (build-a-deck): a deck made for a talk is read from a distance, so no text on its slides may be
// smaller than the minimum. A deck marks its reading on the page, `<html data-reading="talk">`; one read alone, or
// a page that says nothing, is not held to it.
import type { Snapshot } from '../../schemas/snapshot';
import { add, ancestors, empty, type Detection } from './shared';

export interface TalkParams {
  minimumPx: number;
}

export function talkTextMinimum(snapshot: Snapshot, params: TalkParams): Detection {
  const out = empty();
  if (snapshot.find((e) => e.tag === 'html')?.attributes['data-reading'] !== 'talk') return out;
  for (const e of snapshot) {
    if (!e.text) continue;
    // A drawing scales its text by its viewBox, so its computed size says nothing about what is seen.
    if (ancestors(snapshot, e).some((a) => a.tag === 'svg')) {
      out.unverified.push({
        ruleId: 'talk-text-minimum',
        selector: e.selector,
        reason: 'Text in a drawing is scaled by its viewBox: look at its size on the slide.',
      });
      continue;
    }
    if (e.fontSize < params.minimumPx)
      add(
        out,
        'talk-text-minimum',
        'rendered-talk-text-minimum',
        e,
        `${e.fontSize}px`,
        `Text on a talk slide is ${e.fontSize}px, below the minimum of ${params.minimumPx}px.`,
        `Make this text at least ${params.minimumPx}px, or move it to the speaker's notes, or cut it.`,
      );
  }
  return out;
}
