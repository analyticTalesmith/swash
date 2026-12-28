/**
 * Feasibility detection — does a target contrast ratio (or APCA Lc) exist
 * for a given background color across the full fg lightness range?
 *
 * The WCAG ratio formula is `(L_lighter + 0.05) / (L_darker + 0.05)`.
 * For a fixed bg luminance L_bg, the max ratio against any fg is achieved
 * at either L=0 (pure black) or L=1 (pure white) — whichever is farther.
 * Mid-luminance bgs (L≈0.5) have a max ratio of ~3.64:1.
 *
 * APCA has analogous unreachable zones, especially for high Lc targets
 * (90+) on mid-luminance bgs.
 *
 * Returns a ContrastFeasibility object the UI uses to:
 *  - Decide whether to show a dead-zone advisory
 *  - Disable the auto-fix button when no fix is possible
 *  - Suggest a nearest-passing bg L
 */

import { parse, formatCss } from "culori";
import { safeContrastRatio } from "./fix";
import { apcaLC } from "./apca";

export interface ContrastFeasibility {
  reachable: boolean;
  maxRatio: number;
  maxLc: number;
  bestFgL: number;
  hint?: {
    constraint: "wcag-deadzone" | "apca-soft-clamp" | "none";
    bgLProblem?: { from: number; to: number };
    suggestedBgL?: number;
  };
}

const STEPS = 100;

export function checkFeasibility(
  bg: string,
  targetRatio?: number,
  targetLc?: number,
): ContrastFeasibility {
  const bgParsed = parse(bg);
  if (!bgParsed) {
    return {
      reachable: false,
      maxRatio: 1,
      maxLc: 0,
      bestFgL: 0.5,
      hint: { constraint: "none" },
    };
  }

  let maxRatio = 1;
  let maxLc = 0;
  let bestFgL = 0;

  for (let i = 0; i <= STEPS; i++) {
    const l = i / STEPS;
    const fgGray = formatCss({ mode: "oklch", l, c: 0, h: 0 });
    if (!fgGray) continue;
    const ratio = safeContrastRatio(fgGray, bg);
    const lc = Math.abs(apcaLC(fgGray, bg));
    if (ratio > maxRatio) {
      maxRatio = ratio;
      bestFgL = l;
    }
    if (lc > maxLc) maxLc = lc;
  }

  const ratioReachable = targetRatio === undefined || maxRatio >= targetRatio;
  const lcReachable = targetLc === undefined || maxLc >= targetLc;
  const reachable = ratioReachable && lcReachable;

  let hint: ContrastFeasibility["hint"];
  if (!reachable) {
    if (targetRatio !== undefined && !ratioReachable) {
      const band = wcagDeadZoneBand(targetRatio);
      const bgL = oklchLOf(bg) ?? 0.5;
      const suggestedBgL =
        bgL < band.from
          ? band.from
          : bgL > band.to
            ? band.to
            : Math.abs(bgL - band.from) < Math.abs(bgL - band.to)
              ? Math.max(0, band.from - 0.01)
              : Math.min(1, band.to + 0.01);
      hint = {
        constraint: "wcag-deadzone",
        bgLProblem: band,
        suggestedBgL,
      };
    } else if (targetLc !== undefined && !lcReachable) {
      hint = { constraint: "apca-soft-clamp" };
    } else {
      hint = { constraint: "none" };
    }
  }

  return { reachable, maxRatio, maxLc, bestFgL, hint };
}

function oklchLOf(value: string): number | null {
  const parsed = parse(value);
  if (!parsed) return null;
  if ("l" in parsed && typeof parsed.l === "number") return parsed.l;
  return null;
}

/**
 * For a given WCAG target ratio, returns the bg L range where no fg can pass.
 * Derived analytically: the max achievable ratio at bg L_bg is
 *   max((L_bg + 0.05) / 0.05, 1.05 / (L_bg + 0.05))
 *
 * NOTE: WCAG L is relative luminance (linearized + weighted sum), NOT OKLCH L.
 * For UI purposes we approximate using OKLCH L since the user-facing slider
 * is OKLCH L. Precision below 0.02 isn't actionable for UI advisories anyway.
 */
function wcagDeadZoneBand(targetRatio: number): { from: number; to: number } {
  const fromY = targetRatio * 0.05 - 0.05;
  const toY = 1.05 / targetRatio - 0.05;
  const from = Math.max(0, Math.min(1, Math.cbrt(fromY)));
  const to = Math.max(0, Math.min(1, Math.cbrt(toY)));
  return { from, to };
}
