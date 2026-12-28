/**
 * APCA (Accessible Perceptual Contrast Algorithm) — Bronze tier
 *
 * Vendored from the W3 reference implementation:
 *   https://github.com/Myndex/SAPC-APCA — apca-w3.js
 *   Algorithm spec: APCA Bronze (locked 2024)
 *
 * Why vendor instead of npm dep:
 *  - The math is small (~80 lines) and stable (Bronze tier locked)
 *  - Same pattern as culori usage elsewhere in this repo
 *  - One less dependency to track
 *
 * APCA operates on sRGB Y (relative luminance), NOT OKLCH or P3.
 * Callers convert at boundaries. See apca.ts for the user-facing wrapper.
 *
 * Returns Lc — APCA Lightness Contrast — as a signed number.
 *   Positive = dark text on light bg
 *   Negative = light text on dark bg
 *   |Lc| in 0..108 range; below ~15 is considered "invisible"
 */

import { parse, formatRgb } from "culori";

// ─── Magic numbers from APCA Bronze spec ────────────────────────────────────

const SA98G = {
  mainTRC: 2.4,
  sRco: 0.2126729,
  sGco: 0.7151522,
  sBco: 0.072175,
  normBG: 0.56,
  normTXT: 0.57,
  revTXT: 0.62,
  revBG: 0.65,
  blkThrs: 0.022,
  blkClmp: 1.414,
  scaleBoW: 1.14,
  scaleWoB: 1.14,
  loBoWoffset: 0.027,
  loWoBoffset: 0.027,
  deltaYmin: 0.0005,
  loClip: 0.1,
};

// ─── Convert sRGB 0-255 to luminance Y ──────────────────────────────────────

function sRgbToY(r: number, g: number, b: number): number {
  const simple =
    (r / 255) ** SA98G.mainTRC * SA98G.sRco +
    (g / 255) ** SA98G.mainTRC * SA98G.sGco +
    (b / 255) ** SA98G.mainTRC * SA98G.sBco;
  return simple;
}

// ─── Soft-clamp at low Y per spec ───────────────────────────────────────────

function softClampY(Y: number): number {
  return Y > SA98G.blkThrs ? Y : Y + (SA98G.blkThrs - Y) ** SA98G.blkClmp;
}

// ─── Main APCA Lc formula ───────────────────────────────────────────────────

/**
 * Compute APCA Lc from text (foreground) and background Y values.
 * Caller is responsible for converting input colors to sRGB Y first.
 */
export function apcaContrast(txtY: number, bgY: number): number {
  const txtClamped = softClampY(txtY);
  const bgClamped = softClampY(bgY);

  if (Math.abs(bgClamped - txtClamped) < SA98G.deltaYmin) return 0;

  let outputContrast: number;

  if (bgClamped > txtClamped) {
    // Normal polarity: dark text on light bg
    const SAPC =
      (bgClamped ** SA98G.normBG - txtClamped ** SA98G.normTXT) *
      SA98G.scaleBoW;
    outputContrast = SAPC < SA98G.loClip ? 0 : SAPC - SA98G.loBoWoffset;
    return outputContrast * 100;
  } else {
    // Reverse polarity: light text on dark bg
    const SAPC =
      (bgClamped ** SA98G.revBG - txtClamped ** SA98G.revTXT) * SA98G.scaleWoB;
    outputContrast = SAPC > -SA98G.loClip ? 0 : SAPC + SA98G.loWoBoffset;
    return outputContrast * 100;
  }
}

// ─── Helper: parse any CSS color string to sRGB 0-255 components ────────────

export function colorToSrgb(
  value: string,
): { r: number; g: number; b: number } | null {
  const parsed = parse(value);
  if (!parsed) return null;
  // culori's formatRgb returns "rgb(r, g, b)" with 0-255 integer components
  const rgbStr = formatRgb(parsed);
  if (!rgbStr) return null;
  const m = rgbStr.match(/rgb\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/);
  if (!m) return null;
  return {
    r: Number(m[1]),
    g: Number(m[2]),
    b: Number(m[3]),
  };
}

// ─── Convenience wrapper: color strings → Lc ────────────────────────────────

export function apcaLcFromColors(fg: string, bg: string): number {
  const fgRgb = colorToSrgb(fg);
  const bgRgb = colorToSrgb(bg);
  if (!fgRgb || !bgRgb) return 0;
  const txtY = sRgbToY(fgRgb.r, fgRgb.g, fgRgb.b);
  const bgY = sRgbToY(bgRgb.r, bgRgb.g, bgRgb.b);
  return apcaContrast(txtY, bgY);
}
