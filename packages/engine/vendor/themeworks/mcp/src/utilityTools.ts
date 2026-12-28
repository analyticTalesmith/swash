/**
 * S2 utility tool handlers — check_contrast, resolve_color, generate_ramp
 * (logic re-homed from functions/src/api/contrast/check.ts +
 * ramp/resolve.ts + ramp/closestName.ts + ramp/generate.ts in P7d S2).
 *
 * Pure functions over validated inputs: no I/O, no Date, no RNG. All wrap
 * the same engine cores (src/lib/engine/{contrast,ramp,colorNameResolver})
 * the /v1 endpoints wrapped. resolve_color folds the old closest-name
 * endpoint in as a `closestName` response field.
 */

import { converter, formatHex, formatRgb, parse } from "culori";

import {
  apcaLC,
  apcaTier,
  APCA_TIERS,
  checkFeasibility,
  findFixedFgValue,
  findFixedFgValueApca,
  wcagRatio,
} from "../../src/lib/engine/contrast";
import {
  classifyGamut,
  computeAnchorStop,
  findClosestName,
  formatRamp,
  generateRamp,
  type RampCurves,
  type RampInput,
} from "../../src/lib/engine/ramp";
import { resolveColorName } from "../../src/lib/engine/colorNameResolver";
import { makeOklch, type OklchColor } from "../../src/lib/engine/colorScience";

import {
  ToolInputError,
  type ContrastCheckRequest,
  type GenerateRequest,
} from "./schemas";

// ── check_contrast ──────────────────────────────────────────────────

function targetToNumber(t: string): {
  kind: "wcag" | "apca";
  threshold: number;
} {
  if (t.startsWith("wcag-"))
    return { kind: "wcag", threshold: Number(t.slice(5)) };
  return { kind: "apca", threshold: Number(t.slice(5)) };
}

// swash patch 0002: wcagRatio and apcaLC read hex only, so convert every colour to hex first
// (see vendor/PATCHES.md).
function toHexOrSelf(value: string): string {
  const parsed = parse(value.trim());
  return parsed ? formatHex(parsed) : value;
}

export function checkContrast(data: ContrastCheckRequest): unknown {
  const bg = toHexOrSelf(data.bg);
  const fg = toHexOrSelf(data.fg);
  const { target, fix, fixTarget } = data;

  const ratio = wcagRatio(fg, bg);
  const lc = apcaLC(fg, bg);
  const tierInfo = apcaTier(lc);
  const resolved = targetToNumber(target);

  const tiers = APCA_TIERS.map((t) => ({
    tier: t.tier,
    minLc: t.minLc,
    label: t.label,
    achieved: Math.abs(lc) >= t.minLc,
  }));

  const feasibility = checkFeasibility(
    bg,
    resolved.kind === "wcag" ? resolved.threshold : undefined,
    resolved.kind === "apca" ? resolved.threshold : undefined,
  );

  const response: Record<string, unknown> = {
    wcag: {
      ratio,
      passes: { "3": ratio >= 3, "4.5": ratio >= 4.5, "7": ratio >= 7 },
    },
    apca: { lc, tier: tierInfo.tier, tiers },
    feasibility: {
      reachable: feasibility.reachable,
      maxRatio: feasibility.maxRatio,
      maxLc: feasibility.maxLc,
      hint: feasibility.hint ?? null,
    },
  };

  if (fix) {
    const fixResolved = targetToNumber(fixTarget ?? target);
    const inputColor = fix === "bg" ? bg : fg;
    const counterColor = fix === "bg" ? fg : bg;
    const fixed = toHexOrSelf(
      fixResolved.kind === "wcag"
        ? findFixedFgValue(inputColor, counterColor, fixResolved.threshold)
        : findFixedFgValueApca(inputColor, counterColor, fixResolved.threshold),
    );

    const newRatio = fix === "bg" ? wcagRatio(fg, fixed) : wcagRatio(fixed, bg);
    const newLc =
      fix === "bg" ? Math.abs(apcaLC(fg, fixed)) : Math.abs(apcaLC(fixed, bg));
    const reached =
      fixResolved.kind === "wcag"
        ? newRatio >= fixResolved.threshold
        : newLc >= fixResolved.threshold;

    response.fix = {
      appliedTo: fix,
      originalValue: inputColor,
      fixedValue: fixed,
      reached,
    };
  }

  return response;
}

// ── resolve_color ───────────────────────────────────────────────────

const toOklch = converter("oklch");
const toHsl = converter("hsl");
const toP3 = converter("p3");
const toRgb = converter("rgb");

const ACHROMATIC_THRESHOLD = 1e-4;

export function resolveColor(input: string): unknown {
  // Try CSS color string first; fall back to color-name resolver.
  let oklch: OklchColor | null = null;
  let isAchromatic = false;
  let source: "css" | "name" = "css";

  const cssParsed = parse(input.trim());
  if (cssParsed) {
    const o = toOklch(cssParsed);
    if (o) {
      const c = o.c ?? 0;
      const hueDefined = typeof o.h === "number" && Number.isFinite(o.h);
      isAchromatic = c < ACHROMATIC_THRESHOLD || !hueDefined;
      // Hue is meaningless for chromaless inputs; surface 0 + the flag.
      oklch = { l: o.l ?? 0, c, h: hueDefined ? (o.h as number) : 0 };
    }
  }
  if (!oklch) {
    const m = resolveColorName(input);
    if (m) {
      oklch = m.oklch;
      isAchromatic = oklch.c < ACHROMATIC_THRESHOLD;
      source = "name";
    }
  }
  if (!oklch) {
    throw new ToolInputError([
      {
        path: "input",
        code: "unparseable",
        message: "Could not parse input as a color name or CSS color value.",
      },
    ]);
  }

  const culoriOklch = makeOklch(oklch.l, oklch.c, oklch.h);
  const rgb = toRgb(culoriOklch) ?? { r: 0, g: 0, b: 0 };
  const hsl = toHsl(culoriOklch) ?? { h: 0, s: 0, l: 0 };
  const p3 = toP3(culoriOklch) ?? { r: 0, g: 0, b: 0 };

  // Folded-in closest-name lookup (was POST /v1/ramp/closest-name).
  const match = findClosestName(oklch);

  return {
    oklch,
    isAchromatic,
    hex: formatHex(culoriOklch) ?? "#000000",
    rgb: {
      r: typeof rgb.r === "number" ? rgb.r : 0,
      g: typeof rgb.g === "number" ? rgb.g : 0,
      b: typeof rgb.b === "number" ? rgb.b : 0,
    },
    hsl: {
      h: typeof hsl.h === "number" ? hsl.h : 0,
      s: typeof hsl.s === "number" ? hsl.s : 0,
      l: typeof hsl.l === "number" ? hsl.l : 0,
    },
    p3: {
      r: typeof p3.r === "number" ? p3.r : 0,
      g: typeof p3.g === "number" ? p3.g : 0,
      b: typeof p3.b === "number" ? p3.b : 0,
    },
    rgbCss: formatRgb(culoriOklch),
    gamut: classifyGamut(oklch),
    autoAnchorStop: computeAnchorStop(oklch),
    source,
    closestName: match
      ? {
          name: match.name,
          slug: match.slug,
          hex: match.hex,
          deltaE: match.deltaE,
        }
      : null,
  };
}

// ── generate_ramp ───────────────────────────────────────────────────

export function generateRampTool(data: GenerateRequest): unknown {
  const input: RampInput = {
    oklch: data.oklch,
    anchorStop: data.anchorStop,
    curve: data.curve as unknown as RampCurves,
    stopList: data.stopList,
    saturationMode: data.saturationMode,
  };

  const ramp = generateRamp(input);

  // Default output when none specified: just the colors.
  const outputs = data.outputs ?? { colors: true };
  const wantColors = outputs.colors !== false;
  const formats = outputs.formats ?? [];

  const response: Record<string, unknown> = { anchor: ramp.anchor };
  if (wantColors) response.stops = ramp.stops;
  if (formats.length > 0) {
    response.exports = formats.map((spec) => ({
      format: spec.format,
      space: spec.space,
      content: formatRamp(ramp.stops, spec),
    }));
  }
  return response;
}
