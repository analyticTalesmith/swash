// From ../prism src/logic/render/detectors/nonTextContrast.ts at e84c223.
import type { Snapshot } from '../../schemas/snapshot';
import { background, over } from './background';
import { contrast, hex } from './contrast';
import { add, disabled, empty, type Detection } from './shared';
export function nonTextContrast(snapshot: Snapshot, params: { minimumRatio: number }): Detection {
  const out = empty(),
    rule = 'non-text-contrast-minimum';
  for (const e of snapshot) {
    if (
      disabled(e) ||
      !(
        ['textarea', 'select'].includes(e.tag) ||
        (e.tag === 'input' &&
          ![
            'hidden',
            'button',
            'submit',
            'reset',
            'checkbox',
            'radio',
            'range',
            'color',
            'file',
            'image',
          ].includes(e.attributes.type ?? 'text'))
      )
    )
      continue;
    const own = background(snapshot, e);
    if ('reason' in own) {
      out.unverified.push({ ruleId: rule, selector: e.selector, reason: own.reason });
      continue;
    }
    const parent = e.parent === null ? undefined : snapshot[e.parent];
    const bg = background(snapshot, parent ?? e);
    if ('reason' in bg) {
      out.unverified.push({ ruleId: rule, selector: e.selector, reason: bg.reason });
      continue;
    }
    const borders = Object.values(e.border).filter(
      (b) => b.width > 0 && !['none', 'hidden'].includes(b.style),
    );
    const edge = borders
      .map((border) => over(border.colour, bg.colour))
      .reduce(
        (best, colour) => (contrast(colour, bg.colour) > contrast(best, bg.colour) ? colour : best),
        bg.colour,
      );
    const fill = over(e.backgroundColor, bg.colour);
    const edgeRatio = contrast(edge, bg.colour),
      fillRatio = contrast(fill, bg.colour);
    if (Math.max(edgeRatio, fillRatio) < params.minimumRatio)
      add(
        out,
        rule,
        'computed-non-text-contrast',
        e,
        `${edgeRatio.toFixed(2)} (border ${hex(edge)} on ${hex(bg.colour)})`,
        `Control contrast is ${Math.max(edgeRatio, fillRatio).toFixed(2)}, below the minimum of ${params.minimumRatio}.`,
        `Give the control a border or fill that reaches ${params.minimumRatio}:1 against what is around it.`,
      );
  }
  return out;
}
