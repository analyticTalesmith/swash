/**
 * Soft mechanism compiler.
 *
 * Single-direction blurred drop, optionally layered (Material 3 ambient +
 * direct stack). Inset elevation slots emit `inset` layers using the same
 * direction; raised/float slots emit `outer` layers. `longShadowStrength`
 * adds an extra far-offset huge-blur layer ON TOP of the base output (per
 * spec §3.3.1 — additive, not exclusive).
 *
 * All offsets/blurs are scaled by `depthScale`; all opacities by `intensity`.
 */

import type {
  CompiledLayer,
  CompiledSlot,
  SlotName,
  SoftExtensions,
  UniversalParams,
} from "../types";
import { SLOT_NAMES } from "../types";
import { shadowVector } from "../shared/light-angle";
import { mixShadowColor } from "../shared/tint-resolver";

interface SlotShape {
  /** "outer" for raised/float, "inset" for inset slots. */
  type: "outer" | "inset";
  /** Per-slot offset magnitude in px (at depthScale=1, 90° light). */
  baseOffset: number;
  /** Per-slot blur radius in px (at depthScale=1). */
  baseBlur: number;
  /** Direct/top-layer opacity at intensity=1. Slot's primary layer. */
  directOpacity: number;
  /**
   * Ambient layer's offset/blur/opacity (M3 stack). Only populated for
   * raised/float slots; inset slots are single-layer by design.
   */
  ambient?: {
    baseOffset: number;
    baseBlur: number;
    opacity: number;
  };
}

/**
 * Per-slot base shapes. Values calibrated so M3 default preset (intensity=0.5,
 * depthScale=1, lightAngle=90°, layered=on) produces shadow stacks recognizable
 * as Material 3 elevation.
 */
const SLOT_SHAPES: Record<SlotName, SlotShape> = {
  "inset-1": { type: "inset", baseOffset: 1, baseBlur: 2, directOpacity: 0.12 },
  "inset-2": { type: "inset", baseOffset: 2, baseBlur: 4, directOpacity: 0.16 },
  "raised-1": {
    type: "outer",
    baseOffset: 4,
    baseBlur: 8,
    directOpacity: 0.16,
    ambient: { baseOffset: 2, baseBlur: 4, opacity: 0.08 },
  },
  "raised-2": {
    type: "outer",
    baseOffset: 10,
    baseBlur: 20,
    directOpacity: 0.2,
    ambient: { baseOffset: 4, baseBlur: 8, opacity: 0.1 },
  },
  "float-1": {
    type: "outer",
    baseOffset: 10,
    baseBlur: 20,
    directOpacity: 0.2,
    ambient: { baseOffset: 4, baseBlur: 8, opacity: 0.1 },
  },
  "float-2": {
    type: "outer",
    baseOffset: 20,
    baseBlur: 40,
    directOpacity: 0.24,
    ambient: { baseOffset: 8, baseBlur: 16, opacity: 0.12 },
  },
};

const LONG_SHADOW_OFFSET_PX = 32;
const LONG_SHADOW_BLUR_PX = 64;
const LONG_SHADOW_BASE_OPACITY = 0.1;

export function compileSoft(
  universal: UniversalParams,
  ext: SoftExtensions,
): CompiledSlot[] {
  const { lightAngle, intensity, depthScale, tint } = universal;
  const vector = shadowVector(lightAngle, depthScale);
  const color = mixShadowColor(tint, intensity);

  return SLOT_NAMES.map((name) => {
    const shape = SLOT_SHAPES[name];
    const layers: CompiledLayer[] = [];

    layers.push({
      type: shape.type,
      x: vector.dx * shape.baseOffset,
      y: vector.dy * shape.baseOffset,
      blur: shape.baseBlur * depthScale,
      spread: 0,
      color,
      opacity: shape.directOpacity * intensity,
    });

    if (ext.layered && shape.ambient && shape.type === "outer") {
      layers.push({
        type: "outer",
        x: vector.dx * shape.ambient.baseOffset,
        y: vector.dy * shape.ambient.baseOffset,
        blur: shape.ambient.baseBlur * depthScale,
        spread: 0,
        color,
        opacity: shape.ambient.opacity * intensity,
      });

      // Hyperrealism stack — additional ambient layers, each bigger / softer
      // / fainter than the last. Each step roughly doubles offset & blur and
      // halves opacity, modeling multi-bounce light occlusion.
      const extraCount = Math.max(0, Math.min(3, Math.round(ext.extraAmbient)));
      for (let i = 1; i <= extraCount; i++) {
        const factor = 1 + i * 1.4;
        layers.push({
          type: "outer",
          x: vector.dx * shape.ambient.baseOffset * factor,
          y: vector.dy * shape.ambient.baseOffset * factor,
          blur: shape.ambient.baseBlur * factor * depthScale,
          spread: 0,
          color,
          opacity: (shape.ambient.opacity * intensity) / Math.pow(2, i),
        });
      }
    }

    if (ext.longShadowStrength > 0 && shape.type === "outer") {
      const lsMag = LONG_SHADOW_OFFSET_PX * ext.longShadowStrength;
      const lsBlur = LONG_SHADOW_BLUR_PX * ext.longShadowStrength * depthScale;
      const lsOpacity =
        LONG_SHADOW_BASE_OPACITY * ext.longShadowStrength * intensity;
      layers.push({
        type: "outer",
        x: vector.dx * lsMag,
        y: vector.dy * lsMag,
        blur: lsBlur,
        spread: 0,
        color,
        opacity: lsOpacity,
      });
    }

    return { name, layers };
  });
}
