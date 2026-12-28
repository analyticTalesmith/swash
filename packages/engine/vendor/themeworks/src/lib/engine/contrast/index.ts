/**
 * Contrast math for accessibility tiering.
 *
 * Two metrics are exposed:
 *
 *   wcagRatio(bg, fg)  →  WCAG 2 contrast ratio in [1, 21]. Formula is the
 *                         classic sRGB relative-luminance ratio with the +0.05
 *                         clamp. Symmetric (order doesn't matter).
 *
 *   apcaLc(bg, fg)     →  WCAG 3 / APCA Lc, a signed value roughly in
 *                         [-108, 106]. Sign encodes polarity (positive = dark
 *                         text on light bg; negative = light text on dark bg).
 *                         Magnitude is what tier thresholds (15 / 30 / 45 /
 *                         60 / 75 / 90) compare against.
 *
 * Both inputs are sRGB hex strings ("#rrggbb"). The engine emits hex on every
 * ramp stop, so this module never has to touch culori — keeping the matrix
 * recompute cheap and fully synchronous.
 *
 * APCA constants taken from apca-w3 v0.1.9 (Myndex). The algorithm is small
 * enough to inline; pulling the package would add ~3 KB and a transitive on
 * a project where the rest of the contrast surface is built ad-hoc.
 */

import {
  relativeLuminanceFromRgb,
  wcagRatioFromLuminances,
} from "../colorScience";

/** Parse "#rrggbb" or "#rgb" → [r, g, b] in [0, 255]. */
function parseHex(hex: string): [number, number, number] {
  const h = hex.startsWith("#") ? hex.slice(1) : hex;
  const full =
    h.length === 3
      ? h
          .split("")
          .map((c) => c + c)
          .join("")
      : h;
  const n = parseInt(full, 16);
  return [(n >> 16) & 0xff, (n >> 8) & 0xff, n & 0xff];
}

// --- WCAG 2 ---------------------------------------------------------------
// Math itself (linearize + weight + ratio) lives in colorScience.ts, shared
// with typography/contrast.ts. Only the hex parsing stays local per-site.

function relativeLuminance(hex: string): number {
  const [r, g, b] = parseHex(hex);
  return relativeLuminanceFromRgb(r / 255, g / 255, b / 255);
}

/**
 * WCAG 2 contrast ratio. Returns a value in [1, 21]. Symmetric.
 *
 *   ratio = (Lhi + 0.05) / (Llo + 0.05)
 */
export function wcagRatio(aHex: string, bHex: string): number {
  return wcagRatioFromLuminances(
    relativeLuminance(aHex),
    relativeLuminance(bHex),
  );
}

// --- APCA (WCAG 3) --------------------------------------------------------

const APCA_MAIN_TRC = 2.4;
const APCA_R_COEF = 0.2126729;
const APCA_G_COEF = 0.7151522;
const APCA_B_COEF = 0.072175;

/** sRGB → APCA Y. Note APCA uses a single-exponent 2.4 (no piecewise). */
function srgbToYApca(hex: string): number {
  const [r, g, b] = parseHex(hex);
  return (
    APCA_R_COEF * Math.pow(r / 255, APCA_MAIN_TRC) +
    APCA_G_COEF * Math.pow(g / 255, APCA_MAIN_TRC) +
    APCA_B_COEF * Math.pow(b / 255, APCA_MAIN_TRC)
  );
}

const APCA_NORM_BG = 0.56;
const APCA_NORM_TXT = 0.57;
const APCA_REV_TXT = 0.62;
const APCA_REV_BG = 0.65;
const APCA_BLK_THRS = 0.022;
const APCA_BLK_CLMP = 1.414;
const APCA_SCALE = 1.14;
const APCA_LO_OFFSET = 0.027;
const APCA_DELTA_Y_MIN = 0.0005;
const APCA_LO_CLIP = 0.1;

/**
 * APCA Lc — directional contrast. Returns the SIGNED Lc value in
 * approximately [-108, 106]. Magnitude is used for tier thresholds; sign
 * indicates polarity:
 *
 *   Lc > 0  →  bg is lighter than fg (dark text on light bg, "BoW")
 *   Lc < 0  →  fg is lighter than bg (light text on dark bg, "WoB")
 *   Lc = 0  →  insufficient luminance delta (no readable contrast)
 *
 * NOTE: order matters. `apcaLc(bg, fg)` is NOT `apcaLc(fg, bg)`.
 */
export function apcaLc(bgHex: string, fgHex: string): number {
  let bgY = srgbToYApca(bgHex);
  let txtY = srgbToYApca(fgHex);

  // Soft-clamp very dark Y values so near-black contrast doesn't explode.
  if (bgY < APCA_BLK_THRS) {
    bgY += Math.pow(APCA_BLK_THRS - bgY, APCA_BLK_CLMP);
  }
  if (txtY < APCA_BLK_THRS) {
    txtY += Math.pow(APCA_BLK_THRS - txtY, APCA_BLK_CLMP);
  }

  if (Math.abs(bgY - txtY) < APCA_DELTA_Y_MIN) return 0;

  let sapc: number;
  let output: number;

  if (bgY > txtY) {
    // BoW: dark text on light bg.
    sapc =
      (Math.pow(bgY, APCA_NORM_BG) - Math.pow(txtY, APCA_NORM_TXT)) *
      APCA_SCALE;
    output = sapc < APCA_LO_CLIP ? 0 : sapc - APCA_LO_OFFSET;
  } else {
    // WoB: light text on dark bg.
    sapc =
      (Math.pow(bgY, APCA_REV_BG) - Math.pow(txtY, APCA_REV_TXT)) * APCA_SCALE;
    output = sapc > -APCA_LO_CLIP ? 0 : sapc + APCA_LO_OFFSET;
  }

  return output * 100;
}

// --- Tiering ---------------------------------------------------------------

/**
 * Highest text role a given (bg, fg) pair qualifies for under APCA Lc
 * tiering. Tiers are descending-permissive: 90 ⊃ 75 ⊃ 60 ⊃ 45 ⊃ 30 ⊃ 15.
 *
 *   90+ — body text, preferred
 *   75+ — body text, minimum
 *   60+ — small non-body text, UI elements
 *   45+ — large text (24px bold; 36px regular)
 *   30+ — non-essential text (placeholder, disabled, copyright)
 *   15+ — decorative text, dividers
 */
export type ApcaTier = 15 | 30 | 45 | 60 | 75 | 90;
// Internal: name collides with the richer APCA_TIERS re-export from ./apca below.
// Kept for `highestApcaTier` (its signature returns ApcaTier numeric literals).
const APCA_TIER_VALUES: readonly ApcaTier[] = [15, 30, 45, 60, 75, 90];

export type WcagRatioTier = 3 | 4.5 | 7;
export const WCAG_RATIO_TIERS: readonly WcagRatioTier[] = [3, 4.5, 7];

export function highestApcaTier(absLc: number): ApcaTier | null {
  for (let i = APCA_TIER_VALUES.length - 1; i >= 0; i--) {
    if (absLc >= APCA_TIER_VALUES[i]) return APCA_TIER_VALUES[i];
  }
  return null;
}

export function highestWcagTier(ratio: number): WcagRatioTier | null {
  for (let i = WCAG_RATIO_TIERS.length - 1; i >= 0; i--) {
    if (ratio >= WCAG_RATIO_TIERS[i]) return WCAG_RATIO_TIERS[i];
  }
  return null;
}

// --- APCA layer (Slice 1) -------------------------------------------------

export {
  apcaLC,
  apcaTier,
  APCA_TIERS,
  findFixedFgValueApca,
  type ApcaTierId,
  type ApcaTierInfo,
} from "./apca";

// --- WCAG auto-fix (Slice 1) ----------------------------------------------

export {
  findFixedFgValue,
  findFixedFgValueDual,
  type DualFixResult,
} from "./fix";

// --- Feasibility detection ------------------------------------------------

export { checkFeasibility, type ContrastFeasibility } from "./feasibility";
