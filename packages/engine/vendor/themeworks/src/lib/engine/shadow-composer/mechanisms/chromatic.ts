/**
 * Chromatic mechanism compiler — multi-layer hue-shifted shadow.
 *
 * Covers the chromatic-aberration / iridescent / risograph aesthetic family.
 * Each layer is rendered in its own OKLCH color (sourced from `ext.colors[]`)
 * and positioned with an optional rotational `splay` around the surface for
 * the "misregistration" look.
 *
 * Per-layer color flow:
 *   • Recipe knobs — baseHue, hueSeparation, chroma — feed
 *     `generateChromaticColors()` to seed `ext.colors[]`.
 *   • Once seeded, `colors[i]` is the source of truth; the compiler reads it
 *     directly and ignores the recipe. The UI regenerates `colors[]` when
 *     any recipe knob changes, which wipes per-swatch tweaks deliberately.
 *
 * Knobs:
 *   • layerCount  — 2 to 5 chromatic layers per slot.
 *   • hueRange (deg, signed) — total angular span from first to last layer
 *     (UI-only; used to regenerate `colors[]`).
 *   • baseHue (deg) — starting hue (UI-only).
 *   • chroma — OKLCH chroma at recipe time (UI-only).
 *   • softness — multiplier on per-slot blur (0 = razor-sharp Risograph;
 *     1 = full glow).
 *   • splay — 0 = all layers go in light-angle direction (chromatic blur
 *     trail); 1 = layers rotate 360°/N apart around the surface (Risograph
 *     misregistration).
 *
 * Per-slot ladder mirrors Glow's elevation pattern: blur and opacity grow
 * with elevation, with raised-2 / float-1 sharing values (dedup).
 */

import type {
  ChromaticExtensions,
  CompiledLayer,
  CompiledSlot,
  SlotName,
  UniversalParams,
} from "../types";
import type { OklchColor } from "../../colorScience";
import { SLOT_NAMES } from "../types";
import { shadowVector } from "../shared/light-angle";
import { insetHighlightLayer } from "../shared/inset-highlight";

/**
 * Generate per-layer OKLCH colors from the recipe knobs. Used by the UI to
 * seed `ChromaticExtensions.colors` whenever the recipe changes and by the
 * compiler as a tail-fill fallback if `colors` is shorter than `layerCount`.
 *
 * `hueRange` is the total signed span from first to last hue. Per-layer step
 * is `hueRange / (N - 1)`, so the first layer sits at `baseHue` and the last
 * sits at `baseHue + hueRange`. Sign of `hueRange` controls rotation
 * direction on the OKLCH wheel.
 *
 * Lightness is fixed at 0.65 — high enough to read against light surfaces,
 * low enough to read against dark surfaces. The picker can override per layer.
 */
export function generateChromaticColors(
  baseHue: number,
  hueRange: number,
  chroma: number,
  layerCount: number,
): OklchColor[] {
  const clamped = Math.max(2, Math.min(5, Math.round(layerCount)));
  const step = clamped > 1 ? hueRange / (clamped - 1) : 0;
  return Array.from({ length: clamped }, (_, i) => ({
    l: 0.65,
    c: Math.max(0, Math.min(0.4, chroma)),
    h: (((baseHue + i * step) % 360) + 360) % 360,
  }));
}

interface SlotShape {
  type: "outer" | "inset";
  baseOffset: number;
  baseBlur: number;
  /** Total opacity budget across all layers at intensity=1. */
  totalOpacity: number;
}

const SLOT_SHAPES: Record<SlotName, SlotShape> = {
  "inset-1": { type: "inset", baseOffset: 2, baseBlur: 4, totalOpacity: 0.4 },
  "inset-2": { type: "inset", baseOffset: 4, baseBlur: 8, totalOpacity: 0.5 },
  "raised-1": { type: "outer", baseOffset: 4, baseBlur: 8, totalOpacity: 0.5 },
  "raised-2": {
    type: "outer",
    baseOffset: 8,
    baseBlur: 16,
    totalOpacity: 0.6,
  },
  "float-1": { type: "outer", baseOffset: 8, baseBlur: 16, totalOpacity: 0.6 },
  "float-2": {
    type: "outer",
    baseOffset: 14,
    baseBlur: 28,
    totalOpacity: 0.7,
  },
};

/**
 * Per-layer offset direction. At splay=0 every layer falls along the light
 * angle. At splay=1 layers fan out evenly across 360° centered on lightAngle
 * (Riso misregistration). Step is `span / N`, NOT `span / (N-1)` — the
 * latter collapses 0° and 360° into the same direction at full splay.
 */
function layerAngle(
  index: number,
  layerCount: number,
  lightAngle: number,
  splay: number,
): number {
  const span = 360 * splay;
  const step = span / layerCount;
  // Center the spread on lightAngle: i=0 sits at -((N-1)/2) * step.
  return lightAngle + (index - (layerCount - 1) / 2) * step;
}

export function compileChromatic(
  universal: UniversalParams,
  ext: ChromaticExtensions,
): CompiledSlot[] {
  const { lightAngle, intensity, depthScale } = universal;
  const layerCount = Math.max(2, Math.min(5, Math.round(ext.layerCount)));
  const softness = Math.max(0, Math.min(1, ext.softness));
  const splay = Math.max(0, Math.min(1, ext.splay));

  // colors[i] is the source of truth at compile time. Defensive tail-fill
  // from the recipe knobs covers stale snapshots (older URLs, persisted state
  // from before the per-swatch field existed). Truncates if longer than count.
  let colors = ext.colors ?? [];
  if (colors.length < layerCount) {
    const fill = generateChromaticColors(
      ext.baseHue,
      ext.hueRange,
      ext.chroma,
      layerCount,
    );
    colors = [...colors, ...fill.slice(colors.length)];
  } else if (colors.length > layerCount) {
    colors = colors.slice(0, layerCount);
  }

  return SLOT_NAMES.map((name) => {
    const shape = SLOT_SHAPES[name];
    const perLayerOpacity = (shape.totalOpacity * intensity) / layerCount;
    const blur = shape.baseBlur * softness * depthScale;
    const layers: CompiledLayer[] = [];

    for (let i = 0; i < layerCount; i++) {
      const angle = layerAngle(i, layerCount, lightAngle, splay);
      const vec = shadowVector(angle, depthScale);
      layers.push({
        type: shape.type,
        x: vec.dx * shape.baseOffset,
        y: vec.dy * shape.baseOffset,
        blur,
        spread: 0,
        color: { ...colors[i] },
        opacity: perLayerOpacity,
      });
    }

    const ih = insetHighlightLayer(
      ext.insetHighlight,
      universal.surfaceColor,
      name,
    );
    if (ih) layers.push(ih);

    return { name, layers };
  });
}
