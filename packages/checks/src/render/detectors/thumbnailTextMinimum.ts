// Swash's own (build-a-social-image): a social image is glanced at small, so its headline must still be readable
// when the whole canvas is drawn at a thumbnail's width. An image marks its reading on the page,
// `<html data-reading="glance">`, and its headline with `data-headline`; a page that says nothing is not held to it.
import type { Snapshot } from '../../schemas/snapshot';
import { add, ancestors, empty, type Detection } from './shared';

export interface ThumbnailParams {
  thumbnailWidthPx: number;
  minimumPx: number;
}

export function thumbnailTextMinimum(snapshot: Snapshot, params: ThumbnailParams): Detection {
  const out = empty();
  const root = snapshot.find((e) => e.tag === 'html');
  if (root?.attributes['data-reading'] !== 'glance') return out;
  // At a canvas the page is as wide as the image, so the thumbnail's scale is its width over the page's.
  const width = root.box.width;
  const scale = params.thumbnailWidthPx / width;
  const headlines = snapshot.filter(
    (e) => e.text && [e, ...ancestors(snapshot, e)].some((a) => 'data-headline' in a.attributes),
  );
  if (!headlines.length)
    out.unverified.push({
      ruleId: 'thumbnail-text-minimum',
      selector: 'html',
      reason: 'No visible element is marked data-headline, so no headline was judged.',
    });
  for (const e of headlines) {
    // A drawing scales its text by its viewBox, so its computed size says nothing about what is seen.
    if (ancestors(snapshot, e).some((a) => a.tag === 'svg')) {
      out.unverified.push({
        ruleId: 'thumbnail-text-minimum',
        selector: e.selector,
        reason: 'Text in a drawing is scaled by its viewBox: look at the image at thumbnail size.',
      });
      continue;
    }
    const shown = e.fontSize * scale;
    if (shown < params.minimumPx)
      add(
        out,
        'thumbnail-text-minimum',
        'rendered-thumbnail-text-minimum',
        e,
        `${e.fontSize}px, ${shown.toFixed(1)}px at a ${params.thumbnailWidthPx}px thumbnail`,
        `The headline is ${shown.toFixed(1)}px once the image is shrunk to ${params.thumbnailWidthPx}px wide, below the minimum of ${params.minimumPx}px.`,
        `Make the headline at least ${Math.ceil(params.minimumPx / scale)}px on this ${width}px canvas, or cut words until it fits that large.`,
      );
  }
  return out;
}
