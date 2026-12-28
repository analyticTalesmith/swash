/**
 * APCA — user-facing wrapper around vendored math.
 *
 * Exposes:
 *  - apcaLC(fg, bg) — signed Lc value (positive = dark-on-light, negative = light-on-dark)
 *  - apcaTier(lc) — Bronze tier classification with component-class recommendations
 *  - APCA_TIERS — ordered ladder (high → low minLc) for UI rendering
 *  - findFixedFgValueApca — auto-fix (added in Task 1.3)
 *
 * Returns 0 for unparseable inputs (callers should treat 0 as "couldn't compute").
 *
 * APCA Bronze tier reference: https://www.w3.org/WAI/standards-guidelines/wcag/wcag3/
 */

import { parse, formatCss, converter, type Oklch } from "culori";
import { apcaLcFromColors } from "./apca-math";

// Local typed wrapper around culori's mode converter — functions/tsconfig uses
// moduleResolution "node" which doesn't read culori v4's `exports` map, so the
// direct `oklch` import resolves to `unknown` there. The converter() factory is
// typed; we cast its result to the canonical Oklch shape for callers.
const oklch = converter("oklch") as (input: unknown) => Oklch | undefined;

// ─── Public API: signed Lc ──────────────────────────────────────────────────

export function apcaLC(fgValue: string, bgValue: string): number {
  return apcaLcFromColors(fgValue, bgValue);
}

// ─── Bronze tier ladder ─────────────────────────────────────────────────────

export type ApcaTierId =
  | "fluent-body"
  | "body"
  | "content"
  | "large-only"
  | "non-text-ui"
  | "spot"
  | "invisible";

export interface ApcaTierInfo {
  tier: ApcaTierId;
  minLc: number;
  label: string;
  description: string;
  components: string[];
}

export const APCA_TIERS: readonly ApcaTierInfo[] = [
  {
    tier: "fluent-body",
    minLc: 90,
    label: "Fluent body",
    description: "Any text including thin / small / decorative weights.",
    components: ["body", "captions", "footnotes", "thin fonts"],
  },
  {
    tier: "body",
    minLc: 75,
    label: "Body",
    description: "Body text at 16px+ regular weight.",
    components: ["paragraph", "list rows", "form labels"],
  },
  {
    tier: "content",
    minLc: 60,
    label: "Content",
    description: "Content text at 18px+ regular or 14px+ bold.",
    components: ["headings", "secondary text"],
  },
  {
    tier: "large-only",
    minLc: 45,
    label: "Large only",
    description: "Text 24px+ regular or 18px+ bold; non-text UI elements.",
    components: ["display headings", "icon buttons"],
  },
  {
    tier: "non-text-ui",
    minLc: 30,
    label: "Non-text UI",
    description: "Icons, controls, non-content UI affordances.",
    components: ["icons", "borders", "focus rings"],
  },
  {
    tier: "spot",
    minLc: 15,
    label: "Spot",
    description: "Separation lines, decorative-only elements.",
    components: ["dividers", "subtle backgrounds"],
  },
  {
    tier: "invisible",
    minLc: 0,
    label: "Invisible",
    description: "Do not use for any content. Treated as no contrast.",
    components: [],
  },
];

export function apcaTier(lc: number): ApcaTierInfo {
  const absLc = Math.abs(lc);
  // APCA_TIERS is ordered high → low; first match wins.
  for (const tierInfo of APCA_TIERS) {
    if (absLc >= tierInfo.minLc) return tierInfo;
  }
  // Unreachable — last tier has minLc=0 — but TS doesn't know that.
  return APCA_TIERS[APCA_TIERS.length - 1];
}

// ─── APCA auto-fix ──────────────────────────────────────────────────────────

/**
 * APCA auto-fix — binary-search the L (OKLCH lightness) axis of the foreground
 * color, preserving its hue and chroma, until |Lc| meets or exceeds the target.
 *
 * If no L value in [0, 1] reaches the target, returns the L that maximized
 * |Lc| (the "closest attempt"). Callers should pair this with
 * checkFeasibility() to know whether the target was reachable.
 *
 * @param fgValue   Current foreground color (any CSS color string)
 * @param bgValue   Background color (held constant)
 * @param targetLc  Desired |Lc| threshold (typically 75 for body, 90 for fluent)
 */
export function findFixedFgValueApca(
  fgValue: string,
  bgValue: string,
  targetLc: number,
): string {
  const parsedFg = parse(fgValue);
  if (!parsedFg) return fgValue;
  const fgOklch = oklch(parsedFg);
  if (!fgOklch) return fgValue;

  const h = fgOklch.h ?? 0;
  const c = fgOklch.c ?? 0;

  // Determine search direction: if bg is light, fg goes dark; if bg is dark, fg goes light.
  const bgParsed = parse(bgValue);
  if (!bgParsed) return fgValue;
  const bgOklch = oklch(bgParsed);
  const bgL = bgOklch?.l ?? 0.5;
  const direction = bgL > 0.5 ? "dark" : "light"; // direction fg moves

  // Sample L across [0, 1] in 64 steps; pick the best.
  const STEPS = 64;
  let bestL = direction === "dark" ? 0 : 1;
  let bestLc = 0;

  for (let i = 0; i <= STEPS; i++) {
    const l = i / STEPS;
    const candidate = formatCss({ mode: "oklch", l, c, h });
    if (!candidate) continue;
    const lc = Math.abs(apcaLC(candidate, bgValue));
    if (lc > bestLc) {
      bestLc = lc;
      bestL = l;
    }
    if (lc >= targetLc) {
      // First L that hits target — refine via binary search between this and prev step.
      return refineFgL(candidate, bgValue, targetLc, l, direction, c, h);
    }
  }

  // Unreachable — return closest-attempt
  return formatCss({ mode: "oklch", l: bestL, c, h }) ?? fgValue;
}

function refineFgL(
  hitValue: string,
  bgValue: string,
  targetLc: number,
  hitL: number,
  direction: "dark" | "light",
  c: number,
  h: number,
): string {
  // Binary-search between hitL and the next step's L for tighter fit.
  // For dark direction: search DOWN from hitL toward 0 (darker), keeping the passing value
  // For light direction: search UP from hitL toward 1 (lighter), keeping the passing value
  const step = 1 / 64;
  let lo = direction === "dark" ? hitL - step : hitL;
  let hi = direction === "dark" ? hitL : hitL + step;
  for (let iter = 0; iter < 20; iter++) {
    const mid = (lo + hi) / 2;
    const candidate = formatCss({ mode: "oklch", l: mid, c, h });
    if (!candidate) break;
    const lc = Math.abs(apcaLC(candidate, bgValue));
    if (lc >= targetLc) {
      // Found a passing L — keep pushing away from bg's L for maximum margin
      if (direction === "dark") lo = mid;
      else hi = mid;
    } else {
      // Below target — pull back toward the last passing value
      if (direction === "dark") hi = mid;
      else lo = mid;
    }
    if (Math.abs(hi - lo) < 1e-4) break;
  }
  const finalL = direction === "dark" ? lo : hi;
  return formatCss({ mode: "oklch", l: finalL, c, h }) ?? hitValue;
}
