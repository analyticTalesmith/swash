/**
 * Compiled slots → CSS strings, reference tokens, semantic tokens, and the
 * full CompiledOutput payload.
 *
 * Slice 1 supports Soft mechanism only. The slot → reference-token mapping is
 * mechanism-conditional (per spec §8.2.1): under Soft, raised/float slots
 * share `ref-shadow-{100,200,300}` with the natural elevation-ladder dedup
 * (raised-2 and float-1 both reference ref-shadow-200), and inset slots emit
 * their own `ref-shadow-inset-{100,200}` family.
 */

import { gamutMapToSrgb } from "../colorScience";
import type {
  CompiledLayer,
  CompiledOutput,
  CompiledSlot,
  Mechanism,
  ShadowSnapshot,
  SlotName,
} from "./types";

const SOFT_REF_MAPPING: Record<SlotName, string> = {
  "inset-1": "ref-shadow-inset-100",
  "inset-2": "ref-shadow-inset-200",
  "raised-1": "ref-shadow-100",
  "raised-2": "ref-shadow-200",
  "float-1": "ref-shadow-200",
  "float-2": "ref-shadow-300",
};

/**
 * Hard has no natural ladder dedup — every slot has a distinct offset, so
 * each slot earns its own ref token. The `-hard-` family is namespaced to
 * keep coexistence with future multi-mechanism export valid.
 */
const HARD_REF_MAPPING: Record<SlotName, string> = {
  "inset-1": "ref-shadow-hard-inset-100",
  "inset-2": "ref-shadow-hard-inset-200",
  "raised-1": "ref-shadow-hard-100",
  "raised-2": "ref-shadow-hard-200",
  "float-1": "ref-shadow-hard-200",
  "float-2": "ref-shadow-hard-300",
};

/**
 * Glow shares the elevation ladder dedup pattern with Soft (raised-2 and
 * float-1 share a ref token because their compiled values are identical),
 * but lives in a separate `-glow-` family so simultaneous export of the two
 * mechanisms — when the future multi-mechanism export ships — doesn't collide.
 */
const GLOW_REF_MAPPING: Record<SlotName, string> = {
  "inset-1": "ref-shadow-glow-inset-100",
  "inset-2": "ref-shadow-glow-inset-200",
  "raised-1": "ref-shadow-glow-100",
  "raised-2": "ref-shadow-glow-200",
  "float-1": "ref-shadow-glow-200",
  "float-2": "ref-shadow-glow-300",
};

/**
 * Blank emits no shadows — every slot formats to `none` — so the ref tokens
 * are never read in practice. We still produce a named family for shape
 * symmetry; downstream tooling that walks the token map gets a clean empty.
 */
const BLANK_REF_MAPPING: Record<SlotName, string> = {
  "inset-1": "ref-shadow-blank-inset-100",
  "inset-2": "ref-shadow-blank-inset-200",
  "raised-1": "ref-shadow-blank-100",
  "raised-2": "ref-shadow-blank-200",
  "float-1": "ref-shadow-blank-200",
  "float-2": "ref-shadow-blank-300",
};

/**
 * Glass = soft drop bundled with inset-highlight per spec §8.2.1; the family
 * name reuses Soft's `ref-shadow-*` because the underlying drop math is the
 * soft pattern. The bundled inset-highlight rides along inside the same slot
 * value (no separate `ref-inset-*` here — keeping per-mechanism families
 * symmetric for the v1 export).
 */
const GLASS_REF_MAPPING: Record<SlotName, string> = {
  "inset-1": "ref-shadow-glass-inset-100",
  "inset-2": "ref-shadow-glass-inset-200",
  "raised-1": "ref-shadow-glass-100",
  "raised-2": "ref-shadow-glass-200",
  "float-1": "ref-shadow-glass-200",
  "float-2": "ref-shadow-glass-300",
};

/**
 * Dual-tone bundles its light + dark layer pair inside a single slot value;
 * we don't split them across `-light` / `-dark` ref tokens because asymmetry
 * would require per-slot pair authoring (deferred to v2). One ref family per
 * elevation step.
 */
const DUAL_TONE_REF_MAPPING: Record<SlotName, string> = {
  "inset-1": "ref-shadow-dual-inset-100",
  "inset-2": "ref-shadow-dual-inset-200",
  "raised-1": "ref-shadow-dual-100",
  "raised-2": "ref-shadow-dual-200",
  "float-1": "ref-shadow-dual-200",
  "float-2": "ref-shadow-dual-300",
};

/**
 * Skeuomorphic carries the heaviest layer counts (up to 6 bevel + drop +
 * inset-highlight per slot under 3-light embossed). Same family-namespacing
 * pattern; downstream consumers treat the slot value as opaque.
 */
const SKEUOMORPHIC_REF_MAPPING: Record<SlotName, string> = {
  "inset-1": "ref-shadow-bevel-inset-100",
  "inset-2": "ref-shadow-bevel-inset-200",
  "raised-1": "ref-shadow-bevel-100",
  "raised-2": "ref-shadow-bevel-200",
  "float-1": "ref-shadow-bevel-200",
  "float-2": "ref-shadow-bevel-300",
};

/**
 * Chromatic — multi-layer hue-shifted family. Slot values are dense
 * (2..5 chromatic layers + optional inset-highlight); namespaced as
 * `ref-shadow-chroma-*`.
 */
const CHROMATIC_REF_MAPPING: Record<SlotName, string> = {
  "inset-1": "ref-shadow-chroma-inset-100",
  "inset-2": "ref-shadow-chroma-inset-200",
  "raised-1": "ref-shadow-chroma-100",
  "raised-2": "ref-shadow-chroma-200",
  "float-1": "ref-shadow-chroma-200",
  "float-2": "ref-shadow-chroma-300",
};

function refMappingFor(mechanism: Mechanism): Record<SlotName, string> {
  if (mechanism === "soft") return SOFT_REF_MAPPING;
  if (mechanism === "hard") return HARD_REF_MAPPING;
  if (mechanism === "glow") return GLOW_REF_MAPPING;
  if (mechanism === "blank") return BLANK_REF_MAPPING;
  if (mechanism === "glass") return GLASS_REF_MAPPING;
  if (mechanism === "dual-tone") return DUAL_TONE_REF_MAPPING;
  if (mechanism === "skeuomorphic") return SKEUOMORPHIC_REF_MAPPING;
  if (mechanism === "chromatic") return CHROMATIC_REF_MAPPING;
  // Exhaustiveness guard.
  const _exhaustive: never = mechanism;
  throw new Error(`Unknown mechanism: ${String(_exhaustive)}`);
}

/**
 * Format an OKLCH color with applied opacity as a CSS color string.
 * Gamut-maps to sRGB-displayable so downstream tools relying on plain CSS
 * (older Tailwind, non-OKLCH-aware processors) get safe values too.
 */
function formatLayerColor(layer: CompiledLayer): string {
  const mapped = gamutMapToSrgb(layer.color);
  const l = mapped.l.toFixed(4);
  const c = mapped.c.toFixed(4);
  const h = mapped.h.toFixed(1);
  const a = layer.opacity.toFixed(4);
  return `oklch(${l} ${c} ${h} / ${a})`;
}

/**
 * Format a single layer as one box-shadow declaration. The result is one
 * comma-list element of a multi-layer box-shadow value. `inset` keyword is
 * prepended for inset layers.
 */
export function formatLayer(layer: CompiledLayer): string {
  const x = `${roundPx(layer.x)}px`;
  const y = `${roundPx(layer.y)}px`;
  const blur = `${roundPx(layer.blur)}px`;
  const spread = `${roundPx(layer.spread)}px`;
  const color = formatLayerColor(layer);
  const prefix = layer.type === "inset" ? "inset " : "";
  return `${prefix}${x} ${y} ${blur} ${spread} ${color}`;
}

function roundPx(v: number): number {
  // Round to 0.01px to keep CSS clean while preserving sub-pixel detail.
  return Math.round(v * 100) / 100;
}

/** Format a slot's full layer stack as a single comma-separated CSS value. */
export function formatSlotShadow(slot: CompiledSlot): string {
  if (slot.layers.length === 0) return "none";
  return slot.layers.map(formatLayer).join(", ");
}

/**
 * Build refTokens + semTokens maps and the full CompiledOutput from
 * the compiled slot list.
 */
export function buildOutput(
  slots: CompiledSlot[],
  snapshot: ShadowSnapshot,
): CompiledOutput {
  const mapping = refMappingFor(snapshot.mechanism);
  const refTokens: Record<string, string> = {};
  const semTokens: Record<string, string> = {};

  for (const slot of slots) {
    const refName = mapping[slot.name];
    const css = formatSlotShadow(slot);

    // Multiple slots may share the same ref token (intentional elevation
    // ladder dedup). When two slots produce different values for the same
    // ref name, the LATER slot in iteration order wins — the spec
    // semantics are that they should be identical, so a divergence here
    // signals an upstream calibration mismatch that we surface via tests.
    refTokens[refName] = css;
    semTokens[`sem-elevation-${slot.name}`] = `var(--${refName})`;
  }

  return { slots, refTokens, semTokens, snapshot };
}

/**
 * Render a Tailwind v4 `@theme` block. Only the semantic-tier names land in
 * the @theme namespace (per spec §8.2.3) — components key off
 * `shadow-{slot-name}` utilities, not raw ref tokens.
 */
export function formatTailwindV4(output: CompiledOutput): string {
  const lines: string[] = [];
  lines.push("@theme {");
  for (const slot of output.slots) {
    const css = formatSlotShadow(slot);
    lines.push(`  --shadow-${slot.name}: ${css};`);
  }
  lines.push("}");
  return lines.join("\n");
}

/**
 * Render the slot stack as a `filter: drop-shadow(...)` chain. Differences
 * from box-shadow:
 *   • Drop-shadow follows the alpha channel of the target — useful for
 *     SVG icons, transparent PNGs, irregular shapes.
 *   • The `blur` parameter is half the equivalent box-shadow blur (it's a
 *     std-deviation, not a radius). We halve our compiled blur values.
 *   • Spread is NOT supported by drop-shadow — silently dropped here. Layers
 *     with non-zero spread render slightly differently than under box-shadow.
 *   • Inset is NOT supported by drop-shadow — inset layers are skipped with
 *     a comment marking them.
 *
 * Returned form: `filter: drop-shadow(...) drop-shadow(...);` (multiple
 * functions chain naturally in the filter property). Empty layer stacks
 * format to `filter: none;`.
 */
export function formatLayerDropShadow(layer: CompiledLayer): string | null {
  if (layer.type === "inset") return null;
  const x = `${roundPx(layer.x)}px`;
  const y = `${roundPx(layer.y)}px`;
  // drop-shadow blur is std-deviation — half the box-shadow blur radius.
  const blur = `${roundPx(layer.blur / 2)}px`;
  const color = formatLayerColor(layer);
  return `drop-shadow(${x} ${y} ${blur} ${color})`;
}

export function formatSlotDropShadow(slot: CompiledSlot): string {
  const parts: string[] = [];
  let skippedInset = 0;
  for (const layer of slot.layers) {
    const formatted = formatLayerDropShadow(layer);
    if (formatted === null) skippedInset++;
    else parts.push(formatted);
  }
  if (parts.length === 0) return "none";
  const value = parts.join(" ");
  return skippedInset > 0
    ? `${value} /* ${skippedInset} inset layer(s) skipped — drop-shadow doesn't support inset */`
    : value;
}

export function formatDropShadow(output: CompiledOutput): string {
  const lines: string[] = [":root {"];
  for (const slot of output.slots) {
    lines.push(
      `  --filter-shadow-${slot.name}: ${formatSlotDropShadow(slot)};`,
    );
  }
  lines.push("}");
  return lines.join("\n");
}

/** Render a `:root { ... }` block for `css-variables` output format. */
export function formatCssVariables(output: CompiledOutput): string {
  const lines: string[] = [":root {"];
  for (const [name, css] of Object.entries(output.refTokens)) {
    lines.push(`  --${name}: ${css};`);
  }
  for (const [name, ref] of Object.entries(output.semTokens)) {
    lines.push(`  --${name}: ${ref};`);
  }
  lines.push("}");
  return lines.join("\n");
}
