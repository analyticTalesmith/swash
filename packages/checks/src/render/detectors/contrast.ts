// From ../prism src/logic/render/detectors/contrast.ts at e84c223.
import type { Colour } from '../../schemas/snapshot';
const ROUNDING = 100;
function luminance(c: Colour): number {
  const linear = (v: number): number => {
    const n = v / 255;
    return n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * linear(c.r) + 0.7152 * linear(c.g) + 0.0722 * linear(c.b);
}
export function contrast(a: Colour, b: Colour): number {
  const x = luminance(a),
    y = luminance(b);
  return Math.round(((Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)) * ROUNDING) / ROUNDING;
}
export function hex(c: Colour): string {
  return '#' + [c.r, c.g, c.b].map((n) => Math.round(n).toString(16).padStart(2, '0')).join('');
}
