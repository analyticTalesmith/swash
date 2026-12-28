/**
 * Glass mechanism compiler.
 *
 * A soft drop layer bundled with an always-on inset-highlight (the top-edge
 * "1px catch-light" trick that defines the mechanism — without it, glass
 * just looks like a desaturated soft shadow). The inset strength comes from
 * the extension; "off" is forbidden by the type system (Glass insists on a
 * highlight).
 *
 * Optional Liquid-Glass-style specular highlight — a tiny radial bright spot
 * positioned at the light angle (top-left under default 135°). Reads as a
 * spectral catch-light on the glass edge; brings the mechanism close to the
 * iOS 26 / macOS Tahoe Liquid Glass signature without needing real
 * `backdrop-filter` / lensing infrastructure.
 *
 * Backdrop hint is metadata-only in v1 — consumed by the future Backdrop
 * tool. It does not change the compiled shadow output.
 */

import type {
  CompiledLayer,
  CompiledSlot,
  GlassExtensions,
  SlotName,
  UniversalParams,
} from "../types";
import { SLOT_NAMES } from "../types";
import { shadowVector } from "../shared/light-angle";
import { mixShadowColor } from "../shared/tint-resolver";
import {
  highlightColor,
  insetHighlightLayer,
  isInsetHighlightSlot,
} from "../shared/inset-highlight";

interface SlotShape {
  type: "outer" | "inset";
  baseOffset: number;
  baseBlur: number;
  baseOpacity: number;
}

/**
 * Per-slot drop shapes — softer / more diffuse than the Soft mechanism's
 * direct layer because Glass relies more on the inset-highlight + backdrop
 * blur than on the cast shadow itself for "depth" perception.
 */
const SLOT_SHAPES: Record<SlotName, SlotShape> = {
  "inset-1": { type: "inset", baseOffset: 2, baseBlur: 6, baseOpacity: 0.16 },
  "inset-2": { type: "inset", baseOffset: 4, baseBlur: 10, baseOpacity: 0.22 },
  "raised-1": { type: "outer", baseOffset: 6, baseBlur: 18, baseOpacity: 0.16 },
  "raised-2": {
    type: "outer",
    baseOffset: 14,
    baseBlur: 32,
    baseOpacity: 0.22,
  },
  "float-1": { type: "outer", baseOffset: 14, baseBlur: 32, baseOpacity: 0.22 },
  "float-2": { type: "outer", baseOffset: 26, baseBlur: 54, baseOpacity: 0.28 },
};

export function compileGlass(
  universal: UniversalParams,
  ext: GlassExtensions,
): CompiledSlot[] {
  const { lightAngle, intensity, depthScale, surfaceColor, tint } = universal;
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
      opacity: shape.baseOpacity * intensity,
    });

    const ih = insetHighlightLayer(ext.insetHighlight, surfaceColor, name);
    if (ih) layers.push(ih);

    // Specular highlight — small radial inset bright spot positioned toward
    // the light source. Direction is the inverse of shadowVector (light side,
    // not shadow side). Same raised/float-only scope as inset-highlight.
    if (ext.specularStrength > 0 && isInsetHighlightSlot(name)) {
      const lightVec = { dx: -vector.dx, dy: -vector.dy };
      // Lightness +0.10 (vs inset-highlight's +0.05) — specular is brighter.
      const specColor = {
        l: Math.min(1, surfaceColor.l + 0.1),
        c: 0,
        h: 0,
      };
      // Use highlightColor's lightness math even when surface is already L≈1
      // — for very light surfaces, fall back to the inset-highlight color.
      const finalColor =
        surfaceColor.l > 0.95 ? highlightColor(surfaceColor) : specColor;
      // Positioned ~30% into the surface from the light edge; ~6px radius.
      const specOffset = 6;
      layers.push({
        type: "inset",
        x: lightVec.dx * specOffset,
        y: lightVec.dy * specOffset,
        blur: 8,
        spread: -2, // negative spread tightens the bright spot
        color: finalColor,
        opacity: ext.specularStrength * 0.85,
      });
    }

    return { name, layers };
  });
}
