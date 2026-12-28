/**
 * Contrast auto-fix — adjusts foreground OKLCH lightness to hit a target
 * WCAG ratio against a fixed background. Preserves hue + chroma; only
 * mutates L. Binary search converges in ~30 iterations.
 *
 * Promoted from src/app/theme-builder/lib/contrastFix.ts so non-app
 * consumers (the spike, runtime composers, future engine modules)
 * can reuse the same math without app-layer dependencies.
 */

import {
  clampChroma,
  converter,
  parse,
  formatCss as culoriFormat,
  wcagContrast,
} from "culori";

// swash patch 0001: convert to OKLCH instead of relabelling the parsed colour (see vendor/PATCHES.md).
const toOklch = converter("oklch");

import { apcaLC } from "./apca";

const DEFAULT_TARGET_RATIO = 4.5;
const ITERATIONS = 30;
const HEX_ROUNDING_MARGIN = 0.05; // swash patch 0003

/**
 * Find an OKLCH lightness value for `fg` that achieves `targetRatio`
 * (default 4.5:1 / WCAG AA normal text) against `bg`. Preserves the
 * fg's hue + chroma. Returns the original fg string if already passes,
 * if either color is unparseable, or if no L value in [0,1] satisfies
 * the target (extreme bg colors).
 */
export function findFixedFgValue(
  fgValue: string,
  bgValue: string,
  targetRatio: number = DEFAULT_TARGET_RATIO,
): string {
  const fg = parse(fgValue);
  const bg = parse(bgValue);
  if (!fg || !bg) return fgValue;

  if (wcagContrast(fg, bg) >= targetRatio) return fgValue;

  const fgOklch = toOklch(fg);

  // Search direction: bright bg → dark fg; dark bg → light fg.
  const bgL = toOklch(bg).l ?? 0.5;
  const searchDark = bgL > 0.5;

  let lo = searchDark ? 0.0 : (fgOklch.l ?? 0.5);
  let hi = searchDark ? (fgOklch.l ?? 0.5) : 1.0;

  // Widen bounds — the original was below threshold, so the target L
  // lies outside the current value in the search direction.
  if (searchDark) {
    lo = 0.0;
  } else {
    hi = 1.0;
  }

  let lastPassing: number | null = null;
  for (let i = 0; i < ITERATIONS; i++) {
    const mid = (lo + hi) / 2;
    // swash patch 0003: measure the colour a screen can show (clamped to sRGB), not the raw one.
    const candidate = clampChroma(
      { mode: "oklch" as const, l: mid, c: fgOklch.c ?? 0, h: fgOklch.h ?? 0 },
      "oklch",
    );
    const ratio = wcagContrast(candidate, bg);
    // swash patch 0003: aim a little above the target so the colour still passes once it is
    // rounded to 8-bit hex (see vendor/PATCHES.md).
    if (ratio >= targetRatio + HEX_ROUNDING_MARGIN) {
      lastPassing = mid;
      if (searchDark) lo = mid;
      else hi = mid;
    } else {
      if (searchDark) hi = mid;
      else lo = mid;
    }
  }

  // Use the last-passing midpoint when available; otherwise the bound
  // we converged toward (which may still be below threshold for
  // pathological bgs near 50% L — best-effort).
  const finalL = lastPassing ?? (searchDark ? lo : hi);
  const fixed = clampChroma(
    { mode: "oklch" as const, l: finalL, c: fgOklch.c ?? 0, h: fgOklch.h ?? 0 },
    "oklch",
  );
  return culoriFormat(fixed) ?? fgValue;
}

/**
 * Compute the WCAG contrast ratio between two color strings. Returns 1
 * (no contrast / unparseable) on failure so callers can degrade safely.
 *
 * Culori-based (any culori-parseable string, e.g. oklch()), unlike the
 * hand-rolled hex-only path in contrast/index.ts / typography/contrast.ts
 * (different sRGB linearization threshold — not ULP-identical, left
 * separate). `src/lib/theme-builder/contrastAudit.ts`'s
 * `computeContrastRatio` duplicates this exact string+fallback shape but
 * lives outside this task's scope fence — flagged, not touched here.
 */
export function safeContrastRatio(fgValue: string, bgValue: string): number {
  const fg = parse(fgValue);
  const bg = parse(bgValue);
  if (!fg || !bg) return 1;
  return wcagContrast(fg, bg);
}

// ─── Dual-metric fix (P12 S2) ───────────────────────────────────────────────

/** Result of a dual-metric (WCAG + APCA) foreground search. */
export interface DualFixResult {
  /** Suggested foreground color string (hue + chroma preserved). */
  value: string;
  /** WCAG ratio of the suggestion against bg. */
  wcagRatio: number;
  /** Signed APCA Lc of the suggestion against bg. */
  apcaLc: number;
  /** false when NO lightness clears both targets against this bg. */
  reachable: boolean;
}

/**
 * Search the fg's L axis (hue + chroma preserved, 64 steps + exact ends)
 * for a value clearing BOTH targets. Among passing candidates, the one
 * closest to the original fg lightness wins (smallest visual change).
 * When none passes, returns the candidate that maximizes the lagging
 * metric (highest min of the two target fractions), flagged unreachable.
 * Pure + deterministic.
 */
export function findFixedFgValueDual(
  fgValue: string,
  bgValue: string,
  targetRatio: number,
  targetLc: number,
): DualFixResult {
  const fg = parse(fgValue);
  if (!fg) return dualResult(fgValue, bgValue, false);
  const fgOklch = toOklch(fg);
  const fgL = fgOklch.l ?? 0.5;
  const c = fgOklch.c ?? 0;
  const h = fgOklch.h ?? 0;

  const STEPS = 64;
  let bestPass: { value: string; dist: number } | null = null;
  let bestEffort: { value: string; score: number } | null = null;

  for (let i = 0; i <= STEPS; i++) {
    const l = i / STEPS;
    const candidate = culoriFormat({ mode: "oklch", l, c, h });
    if (!candidate) continue;
    const ratio = safeContrastRatio(candidate, bgValue);
    const absLc = Math.abs(apcaLC(candidate, bgValue));
    if (ratio >= targetRatio && absLc >= targetLc) {
      const dist = Math.abs(l - fgL);
      if (!bestPass || dist < bestPass.dist)
        bestPass = { value: candidate, dist };
    }
    const score = Math.min(ratio / targetRatio, absLc / targetLc);
    if (!bestEffort || score > bestEffort.score) {
      bestEffort = { value: candidate, score };
    }
  }

  if (bestPass) return dualResult(bestPass.value, bgValue, true);
  return dualResult(bestEffort?.value ?? fgValue, bgValue, false);
}

function dualResult(
  value: string,
  bgValue: string,
  reachable: boolean,
): DualFixResult {
  return {
    value,
    wcagRatio: safeContrastRatio(value, bgValue),
    apcaLc: apcaLC(value, bgValue),
    reachable,
  };
}
