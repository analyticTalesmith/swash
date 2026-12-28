/**
 * formatRamp — emits ref tokens in one of four wrapper formats and a
 * chosen color space.
 *
 * Reference-tokens-only by spec: no semantic layer. The user wires their
 * own semantic mapping (e.g. Tailwind `--color-primary-500: var(--tw-ref-color-...)`)
 * downstream. Each format is a different syntactic wrapper around the same
 * per-stop values.
 *
 * Spec: .claude/docs/planning/tools/ramp.md §6.5.
 */

import type { ColorSpace, ExportFormat, RampStopResult } from "./types";

export interface FormatOptions {
  format: ExportFormat;
  space: ColorSpace;
  /** Prefix segment, e.g. "tw" → --tw-ref-color-…; empty → --ref-color-… */
  prefix: string;
  /** Slugged ramp name, e.g. "ocean-blue". */
  name: string;
}

// ── Per-space value rendering ─────────────────────────────────────

function fmtOklch(s: RampStopResult): string {
  const L = round(s.oklch.l, 4);
  const C = round(s.oklch.c, 4);
  const H = round(s.oklch.h, 2);
  return `oklch(${L} ${C} ${H})`;
}

function fmtRgb(s: RampStopResult): string {
  const r = clamp255(s.rgb.r);
  const g = clamp255(s.rgb.g);
  const b = clamp255(s.rgb.b);
  return `rgb(${r} ${g} ${b})`;
}

function fmtHsl(s: RampStopResult): string {
  const h = round(s.hsl.h, 1);
  const sPct = Math.round((s.hsl.s ?? 0) * 100);
  const lPct = Math.round(s.hsl.l * 100);
  return `hsl(${h} ${sPct}% ${lPct}%)`;
}

function fmtP3(s: RampStopResult): string {
  const r = round(s.p3.r, 4);
  const g = round(s.p3.g, 4);
  const b = round(s.p3.b, 4);
  return `color(display-p3 ${r} ${g} ${b})`;
}

function fmtHex(s: RampStopResult): string {
  return s.hex;
}

function renderValue(s: RampStopResult, space: ColorSpace): string {
  switch (space) {
    case "oklch":
      return fmtOklch(s);
    case "hex":
      return fmtHex(s);
    case "rgb":
      return fmtRgb(s);
    case "hsl":
      return fmtHsl(s);
    case "p3":
      return fmtP3(s);
    default: {
      // Exhaustiveness check: if a new ColorSpace is added without
      // covering it here, this throws at the call site instead of
      // silently emitting `undefined` into a CSS file.
      const _exhaustive: never = space;
      throw new Error(`Unsupported color space: ${String(_exhaustive)}`);
    }
  }
}

// ── Format wrappers ───────────────────────────────────────────────

function tokenName(prefix: string, name: string, stop: number): string {
  const seg =
    prefix.length > 0 ? `--${prefix}-ref-color-${name}` : `--ref-color-${name}`;
  return `${seg}-${stop}`;
}

function formatCssVariables(
  stops: RampStopResult[],
  opts: FormatOptions,
): string {
  const lines = stops.map(
    (s) =>
      `  ${tokenName(opts.prefix, opts.name, s.stop)}: ${renderValue(s, opts.space)};`,
  );
  return `:root {\n${lines.join("\n")}\n}`;
}

function formatTailwindV4(
  stops: RampStopResult[],
  opts: FormatOptions,
): string {
  const lines = stops.map(
    (s) =>
      `  ${tokenName(opts.prefix, opts.name, s.stop)}: ${renderValue(s, opts.space)};`,
  );
  return `@theme {\n${lines.join("\n")}\n}`;
}

function formatTailwindV3(
  stops: RampStopResult[],
  opts: FormatOptions,
): string {
  const lines = stops.map(
    (s) => `    '${s.stop}': '${renderValue(s, opts.space)}',`,
  );
  return [
    "// Add to your tailwind.config.js theme.extend.colors:",
    "{",
    `  '${opts.name}': {`,
    ...lines,
    "  }",
    "}",
  ].join("\n");
}

function formatJson(stops: RampStopResult[], opts: FormatOptions): string {
  const ramp: Record<string, Record<string, unknown>> = {};
  for (const s of stops) {
    ramp[String(s.stop)] = {
      oklch: fmtOklch(s),
      hex: s.hex,
      rgb: fmtRgb(s),
      hsl: fmtHsl(s),
      p3: fmtP3(s),
      gamut: s.gamut,
      clampedToSrgb: s.clampedToSrgb,
      clampedToP3: s.clampedToP3,
    };
  }
  const payload = { [`ref-color-${opts.name}`]: ramp };
  return JSON.stringify(payload, null, 2);
}

// ── Entry point ───────────────────────────────────────────────────

export function formatRamp(
  stops: RampStopResult[],
  opts: FormatOptions,
): string {
  switch (opts.format) {
    case "tailwind-v4":
      return formatTailwindV4(stops, opts);
    case "tailwind-v3":
      return formatTailwindV3(stops, opts);
    case "css-variables":
      return formatCssVariables(stops, opts);
    case "json":
      return formatJson(stops, opts);
    default: {
      const _exhaustive: never = opts.format;
      throw new Error(`Unsupported format: ${String(_exhaustive)}`);
    }
  }
}

// ── Helpers ───────────────────────────────────────────────────────

function round(n: number, digits: number): number {
  const f = 10 ** digits;
  return Math.round(n * f) / f;
}

function clamp255(channel: number): number {
  return Math.max(0, Math.min(255, Math.round(channel * 255)));
}
