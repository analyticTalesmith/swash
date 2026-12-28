/**
 * Dual-tone mechanism compiler (neumorphic / claymorphic family).
 *
 * Two paired drops at OPPOSITE angles per slot:
 *   • Light shadow blooms TOWARD the light source (the lit edge — top-left
 *     under the default 135° light).
 *   • Dark shadow falls AWAY from the light source (the shadow edge —
 *     bottom-right under default light).
 *
 * Pair-asymmetry ∈ [-1, +1] (spec §3.3.2):
 *   •  0 (default, locked): mirror — both shadows at full size.
 *   • +1: light dominant — dark shadow shrinks to 0.3× of light.
 *   • -1: dark dominant — light shadow shrinks to 0.3× of dark.
 *
 * Light/dark colors default to the canonical neumorphic pair (spec §4.1.1):
 *   • light = oklch(95% 0 0)
 *   • dark  = oklch(15% 0 0)
 * but are exposed via `ext.lightColor` / `ext.darkColor` so warm or cool
 * dual-tone variants can be authored.
 *
 * Inset-highlight is mechanism-controlled (off / subtle / standard / heavy).
 * The cross-cutting helper enforces raised/float-only scope.
 */

import type {
  CompiledLayer,
  CompiledSlot,
  DualToneExtensions,
  SlotName,
  UniversalParams,
} from "../types";
import { SLOT_NAMES } from "../types";
import { shadowVector } from "../shared/light-angle";
import { insetHighlightLayer } from "../shared/inset-highlight";

export const DUAL_TONE_DEFAULT_LIGHT = { l: 0.95, c: 0, h: 0 } as const;
export const DUAL_TONE_DEFAULT_DARK = { l: 0.15, c: 0, h: 0 } as const;

interface SlotShape {
  type: "outer" | "inset";
  /** Per-slot offset magnitude in px at depthScale=1, asymmetry=0. */
  baseOffset: number;
  /** Per-slot blur radius in px at depthScale=1. */
  baseBlur: number;
  /** Light-side opacity at intensity=1. */
  lightOpacity: number;
  /** Dark-side opacity at intensity=1. */
  darkOpacity: number;
}

const SLOT_SHAPES: Record<SlotName, SlotShape> = {
  "inset-1": {
    type: "inset",
    baseOffset: 2,
    baseBlur: 4,
    lightOpacity: 0.5,
    darkOpacity: 0.4,
  },
  "inset-2": {
    type: "inset",
    baseOffset: 4,
    baseBlur: 8,
    lightOpacity: 0.6,
    darkOpacity: 0.5,
  },
  "raised-1": {
    type: "outer",
    baseOffset: 6,
    baseBlur: 12,
    lightOpacity: 0.5,
    darkOpacity: 0.4,
  },
  "raised-2": {
    type: "outer",
    baseOffset: 10,
    baseBlur: 20,
    lightOpacity: 0.6,
    darkOpacity: 0.5,
  },
  "float-1": {
    type: "outer",
    baseOffset: 10,
    baseBlur: 20,
    lightOpacity: 0.6,
    darkOpacity: 0.5,
  },
  "float-2": {
    type: "outer",
    baseOffset: 18,
    baseBlur: 36,
    lightOpacity: 0.7,
    darkOpacity: 0.6,
  },
};

/**
 * Asymmetry → per-side scale. At ±1, smaller side reaches 30% of larger.
 *   asymmetry =  0 → { light: 1.0, dark: 1.0 }
 *   asymmetry = +1 → { light: 1.0, dark: 0.3 }
 *   asymmetry = -1 → { light: 0.3, dark: 1.0 }
 */
export function pairScales(asymmetry: number): { light: number; dark: number } {
  const a = Math.max(-1, Math.min(1, asymmetry));
  if (a >= 0) return { light: 1, dark: 1 - 0.7 * a };
  return { light: 1 + 0.7 * a, dark: 1 };
}

export function compileDualTone(
  universal: UniversalParams,
  ext: DualToneExtensions,
): CompiledSlot[] {
  const { lightAngle, intensity, depthScale, surfaceColor } = universal;
  // shadowVector points the way the dark shadow falls (away from light).
  // The light shadow is the inverse direction (toward the light).
  const darkVec = shadowVector(lightAngle, depthScale);
  const lightVec = { dx: -darkVec.dx, dy: -darkVec.dy };
  const { light: lightScale, dark: darkScale } = pairScales(ext.pairAsymmetry);

  return SLOT_NAMES.map((name) => {
    const shape = SLOT_SHAPES[name];
    const layers: CompiledLayer[] = [];

    // Light shadow — toward the light source.
    layers.push({
      type: shape.type,
      x: lightVec.dx * shape.baseOffset * lightScale,
      y: lightVec.dy * shape.baseOffset * lightScale,
      blur: shape.baseBlur * lightScale * depthScale,
      spread: 0,
      color: { ...ext.lightColor },
      opacity: shape.lightOpacity * intensity,
    });

    // Dark shadow — away from the light source.
    layers.push({
      type: shape.type,
      x: darkVec.dx * shape.baseOffset * darkScale,
      y: darkVec.dy * shape.baseOffset * darkScale,
      blur: shape.baseBlur * darkScale * depthScale,
      spread: 0,
      color: { ...ext.darkColor },
      opacity: shape.darkOpacity * intensity,
    });

    const ih = insetHighlightLayer(ext.insetHighlight, surfaceColor, name);
    if (ih) layers.push(ih);

    return { name, layers };
  });
}
