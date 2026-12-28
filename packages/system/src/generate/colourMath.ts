// From ../prism src/logic/generators/colourMath.ts at e84c223, without `hexMeeting`, which only Prism's contrast
// generator used (the engine's `contrast` tool does that job, ADR 0015).
import { formatHex, inGamut, oklch, toGamut, wcagContrast, type Color, type Oklch } from 'culori';
import { TABLES } from './tables';
const gamut = toGamut('rgb', 'oklch');
/** The colour mapped into sRGB and rounded, with chroma cut until the rounded colour is inside. */
export function mapped(color: Oklch): Oklch {
  const c = oklch(gamut(color));
  const result: Oklch = {
    mode: 'oklch',
    l: Math.round(c.l * TABLES.precision) / TABLES.precision,
    c: Math.floor(c.c * TABLES.precision) / TABLES.precision,
    h: Math.round((c.h ?? color.h ?? 0) * TABLES.precision) / TABLES.precision,
  };
  while (!inGamut('rgb')(result) && result.c > 0)
    result.c = Math.max(0, Math.round(result.c * TABLES.precision - 1) / TABLES.precision);
  return result;
}
/**
 * The lower of the contrast of two colours and of the two in the 8 bits a channel a screen shows. A colour
 * fitted right to a floor on the unrounded values can otherwise be shown just below it.
 */
export function screenContrast(a: Color, b: Color): number {
  return Math.min(wcagContrast(a, b), wcagContrast(formatHex(a), formatHex(b)));
}
/** The colour at the nearest lightness that meets `floor` on every background, or none if no lightness does. */
export function findLightness(
  color: Oklch,
  backgrounds: Oklch[],
  floor: number,
): Oklch | undefined {
  const meets = (c: Oklch) => backgrounds.every((bg) => screenContrast(c, bg) >= floor);
  const original = mapped(color);
  if (meets(original)) return original;
  const choices: Oklch[] = [];
  for (const end of [0, 1]) {
    if (!meets(mapped({ ...color, l: end }))) continue;
    let good = end,
      bad = color.l;
    while (Math.abs(good - bad) > TABLES.tolerance) {
      const mid = (good + bad) / TABLES.halves;
      if (meets(mapped({ ...color, l: mid }))) good = mid;
      else bad = mid;
    }
    // Contrast in 8 bits rises in steps, so one margin past `good` may not be far enough.
    const step = Math.sign(end - color.l) * TABLES.margin;
    let l = good,
      result: Oklch;
    do {
      l = Math.max(0, Math.min(1, l + step));
      result = mapped({ ...color, l });
    } while (step && !meets(result) && l !== end);
    if (meets(result)) choices.push(result);
  }
  return choices.sort((a, b) => Math.abs(a.l - color.l) - Math.abs(b.l - color.l))[0];
}
