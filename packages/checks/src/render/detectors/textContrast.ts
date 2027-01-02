// From ../prism src/logic/render/detectors/textContrast.ts at e84c223.
import type { Snapshot } from '../../schemas/snapshot';
import { background, over } from './background';
import { contrast, hex } from './contrast';
import { add, disabled, empty, type Detection } from './shared';
const BOLD_WEIGHT = 700;
export function textContrast(
  snapshot: Snapshot,
  params: { normalRatio: number; largeRatio: number; largeTextPx: number; largeBoldTextPx: number },
): Detection {
  const out = empty(),
    rule = 'text-contrast-minimum';
  for (const e of snapshot) {
    if (!e.text || disabled(e)) continue;
    const words = e.svgWords;
    if (words && 'unknown' in words) {
      out.unverified.push({ ruleId: rule, selector: e.selector, reason: words.unknown });
      continue;
    }
    // Words in an SVG sit on the shape under them; with none, on the page behind the whole SVG.
    const behind = words?.svg === undefined || words.svg === null ? e : (snapshot[words.svg] ?? e);
    const bg = words?.beneath ? { colour: words.beneath } : background(snapshot, behind);
    if ('reason' in bg) {
      out.unverified.push({ ruleId: rule, selector: e.selector, reason: bg.reason });
      continue;
    }
    const fg = over(words?.fill ?? e.color, bg.colour),
      ratio = contrast(fg, bg.colour);
    const large =
      e.fontSize >= params.largeTextPx ||
      (e.fontSize >= params.largeBoldTextPx && e.fontWeight >= BOLD_WEIGHT);
    const minimum = large ? params.largeRatio : params.normalRatio;
    if (ratio < minimum)
      add(
        out,
        rule,
        'computed-text-contrast',
        e,
        `${ratio.toFixed(2)} (${hex(fg)} on ${hex(bg.colour)})`,
        `Text contrast is ${ratio.toFixed(2)}, below the minimum of ${minimum} for ${large ? 'large' : 'body'} text.`,
        `Change the text or its background colour until the pair reaches ${minimum}:1; the contrast tool gives the nearest passing colour.`,
      );
  }
  return out;
}
