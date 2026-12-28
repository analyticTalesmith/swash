/**
 * generateRamp — orchestrates the full per-input pipeline.
 *
 *   1. Resolve anchor stop (auto via formula, or honor explicit pin).
 *   2. Solve L curve so it passes through (anchorStop, anchorL) exactly.
 *   3. Evaluate L / H / S curves at output stops (11 or 19).
 *   4. Build canonical OKLCH for each stop.
 *   5. Convert to per-space alternates with clampToGamut applied.
 *   6. Classify gamut state.
 *
 * OKLCH stays canonical. Clamping happens only inside per-space conversion
 * (per spec §7). Hue and saturation have no clamping at the curve level —
 * any chroma overflow surfaces as gamut state, not as a silent reduction
 * of the stored OKLCH.
 *
 * Spec: .claude/docs/planning/tools/ramp.md §11.
 */

import { converter, formatHex } from "culori";

import { makeOklch, type OklchColor } from "../colorScience";
import { computeAnchorStop } from "./computeAnchorStop";
import {
  evaluateHueCurve,
  evaluateLightnessCurve,
  evaluateSaturationCurve,
} from "./curves";
import { classifyGamut, clampToGamut } from "./clampToGamut";
import { solveAnchorPin } from "./solveAnchorPin";
import {
  CANONICAL_STOPS,
  STOPS_19,
  type RampInput,
  type RampStop,
  type RampStopResult,
} from "./types";

const toRgb = converter("rgb");
const toHsl = converter("hsl");
const toP3 = converter("p3");

export interface GenerateRampResult {
  stops: RampStopResult[];
  anchor: {
    stop: RampStop;
    mode: "auto" | "explicit";
    lmaxNudge: number;
    lminNudge: number;
    interiorReshape: number;
    pinClamped: boolean;
  };
}

function clampUnit(v: number): number {
  // NaN/Infinity guard — `Math.max/Math.min` propagate NaN. External
  // callers (web app or API consumers feeding handcrafted curves) can
  // smuggle NaN past the Zod boundary in extreme edge cases; coerce to
  // a safe value instead of polluting the entire ramp.
  if (!Number.isFinite(v)) return 0;
  return Math.max(0, Math.min(1, v));
}

function safeFiniteNumber(v: number, fallback = 0): number {
  return Number.isFinite(v) ? v : fallback;
}

export function generateRamp(input: RampInput): GenerateRampResult {
  // 1. Resolve anchor stop.
  const anchorStop: RampStop =
    input.anchorStop === "auto"
      ? computeAnchorStop(input.oklch)
      : input.anchorStop;
  const anchorMode = input.anchorStop === "auto" ? "auto" : "explicit";

  // 2. Solve the L curve so the anchor passes through (anchorStop, input.l).
  const solved = solveAnchorPin(input.curve.L, anchorStop, input.oklch.l);

  // 3. Determine output stops.
  const outputStops = input.stopList === 11 ? CANONICAL_STOPS : STOPS_19;

  // 4. Evaluate the three curves. L and H feed into S because gamut-target
  // mode needs to know each stop's L and H to compute max sRGB chroma.
  const Ls = evaluateLightnessCurve(solved.nodes, outputStops);
  const Hs = evaluateHueCurve(input.curve.H, input.oklch.h, outputStops);
  const Cs = evaluateSaturationCurve(
    input.curve.S,
    input.oklch.c,
    outputStops,
    Ls,
    Hs,
    input.saturationMode ?? "gamut-target",
  );

  // 5. Build per-stop OKLCH and conversions.
  const stops: RampStopResult[] = outputStops.map((stop, i) => {
    const oklch: OklchColor = {
      l: clampUnit(Ls[i]),
      c: Math.max(0, Cs[i]),
      h: ((Hs[i] % 360) + 360) % 360,
    };

    const srgb = clampToGamut(oklch, "rgb");
    const p3 = clampToGamut(oklch, "p3");

    const culoriOklch = makeOklch(srgb.value.l, srgb.value.c, srgb.value.h);
    const rgb = toRgb(culoriOklch) ?? { r: 0, g: 0, b: 0 };
    const hsl = toHsl(culoriOklch) ?? { h: 0, s: 0, l: 0 };

    const culoriP3In = makeOklch(p3.value.l, p3.value.c, p3.value.h);
    const p3rgb = toP3(culoriP3In) ?? { r: 0, g: 0, b: 0 };

    const hex = formatHex(culoriOklch) ?? "#000000";

    return {
      stop,
      oklch,
      hex,
      rgb: {
        r: safeFiniteNumber(rgb.r as number),
        g: safeFiniteNumber(rgb.g as number),
        b: safeFiniteNumber(rgb.b as number),
      },
      hsl: {
        h: safeFiniteNumber(hsl.h as number),
        s: safeFiniteNumber(hsl.s as number),
        l: safeFiniteNumber(hsl.l as number),
      },
      p3: {
        r: safeFiniteNumber(p3rgb.r as number),
        g: safeFiniteNumber(p3rgb.g as number),
        b: safeFiniteNumber(p3rgb.b as number),
      },
      gamut: classifyGamut(oklch),
      clampedToSrgb: srgb.clamped,
      clampedToP3: p3.clamped,
    };
  });

  return {
    stops,
    anchor: {
      stop: anchorStop,
      mode: anchorMode,
      lmaxNudge: solved.lmaxNudge,
      lminNudge: solved.lminNudge,
      interiorReshape: solved.interiorReshape,
      pinClamped: solved.pinClamped,
    },
  };
}
