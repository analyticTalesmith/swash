/**
 * Focus Ring engine — types.
 *
 * F2 extends the F1 scaffold with the full snapshot shape per spec §3.4
 * (universal + variants + per-theme override). F3 lights up palette binding
 * + variant token emission; F4 lights up per-theme override emission;
 * F5 lights up the contrast matrix.
 *
 * Key invariants:
 * - `variants.focus.enabled` MUST be true. The compiler refuses snapshots
 *   where it is false (a focus-ring tool that doesn't author a focus ring
 *   is meaningless). The Zod schema enforces this at the API boundary.
 * - Width / offset / rendering are shared across all enabled variants —
 *   the canonical UDS contract. Variants differ only in color slot.
 *
 * Spec: .claude/docs/planning/tools/focus-ring.md §1.2 (module inventory) + §3.
 */

import type { OklchColor } from "../colorScience";

/** Preset library ids (spec §3.3). */
export type FocusRingPreset =
  | "strict-wcag-aa"
  | "strict-wcag-aaa"
  | "material-2dp"
  | "material-3dp-expressive"
  | "apple-hig"
  | "carbon-focus-and-danger"
  | "fluent-1dp-with-gap"
  | "custom";

/** Variant names (spec §3.2 — fixed at four in v1). */
export type FocusRingVariantName = "focus" | "danger" | "success" | "warning";

/** Rendering mode (spec §7). */
export type FocusRingRenderingMode =
  "box-shadow" | "inset-shadow" | "outline-offset";

/** Per-theme color override mode (spec §5). */
export type FocusRingPerThemeOverrideMode = "none" | "auto" | "manual";

/**
 * Color source for a variant. Either a palette slot reference (resolved
 * against the bound palette at compile time) or an inline custom OKLCH
 * (spec §3.4 + §4.1).
 */
export type FocusRingColorSource =
  { kind: "slot"; slot: string } | { kind: "custom"; color: OklchColor };

/** Per-variant config (spec §3.4). */
export interface FocusRingVariantConfig {
  enabled: boolean;
  color: FocusRingColorSource;
}

/** Universal parameters shared across all enabled variants (spec §3.1). */
export interface FocusRingUniversalParams {
  /** Ring thickness in px. Range 1-8 per spec §3.1. */
  width: number;
  /** Gap between element and ring in px. Range 0-8 per spec §3.1. */
  offset: number;
  /**
   * Rendering mechanism (spec §7).
   * - `box-shadow` — outset; paints outside the element (can be clipped by ancestor overflow).
   * - `inset-shadow` — `box-shadow:inset`; paints inside the element (never clipped, overlaps content edge).
   * - `outline-offset` — `outline` with negative offset; inside the element via outline.
   */
  rendering: FocusRingRenderingMode;
}

/** Manual per-theme overrides map (spec §5.3). */
export interface FocusRingThemeOverrides {
  light: Partial<Record<FocusRingVariantName, FocusRingColorSource>>;
  dark: Partial<Record<FocusRingVariantName, FocusRingColorSource>>;
}

/**
 * Snapshot — serializable input contract per spec §3.4. Identifies a preset
 * (or `custom`), the universal params, the variant set, and the per-theme
 * override mode. Round-trips through URL codec (F3+) and Zod schema.
 */
export interface FocusRingSnapshot {
  version: 1;
  preset: FocusRingPreset;
  universal: FocusRingUniversalParams;
  variants: {
    focus: FocusRingVariantConfig;
    danger?: FocusRingVariantConfig;
    success?: FocusRingVariantConfig;
    warning?: FocusRingVariantConfig;
  };
  perThemeOverride: FocusRingPerThemeOverrideMode;
  /** Present iff `perThemeOverride === 'manual'`. */
  themeOverrides?: FocusRingThemeOverrides;
}

/**
 * Compiled output per architecture §9.8 (flat top-level shape). Token maps
 * are populated incrementally: F2 emits ref + sem for the `focus` variant;
 * F3 emits other variants; F4 emits per-theme overrides; F6 emits exports[].
 */
export interface CompiledFocusRingOutput {
  refTokens: Record<string, string>;
  semTokens: Record<string, string>;
  compTokens: Record<string, string>;
}
