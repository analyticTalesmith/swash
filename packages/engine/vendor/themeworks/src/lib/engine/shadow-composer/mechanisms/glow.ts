/**
 * Glow mechanism compiler.
 *
 * Radial outward blur, no offset, brand-tinted. Defining property: shadow
 * radiates evenly around the surface — light angle is irrelevant. The
 * `glowColor` extension IS the shadow color (Glow doesn't go through
 * `mixShadowColor`'s dim-toward-tint path because the whole point of a glow
 * is that it reads chromatically rather than as a subtle tinted shadow).
 *
 * Per-slot ladder uses blur radius and opacity — both grow with elevation.
 * `spreadMult` (0.5–2.0) is a multiplier on every slot's blur. Inset slots
 * emit `inset` glow layers (inner radial halo).
 */

import type {
  CompiledLayer,
  CompiledSlot,
  GlowExtensions,
  SlotName,
  UniversalParams,
} from "../types";
import { SLOT_NAMES } from "../types";

interface SlotShape {
  type: "outer" | "inset";
  /** Per-slot blur in px at depthScale=1, spreadMult=1. */
  baseBlur: number;
  /** Layer opacity at intensity=1. */
  baseOpacity: number;
}

const SLOT_SHAPES: Record<SlotName, SlotShape> = {
  "inset-1": { type: "inset", baseBlur: 4, baseOpacity: 0.2 },
  "inset-2": { type: "inset", baseBlur: 8, baseOpacity: 0.3 },
  "raised-1": { type: "outer", baseBlur: 8, baseOpacity: 0.25 },
  "raised-2": { type: "outer", baseBlur: 14, baseOpacity: 0.35 },
  "float-1": { type: "outer", baseBlur: 14, baseOpacity: 0.35 },
  "float-2": { type: "outer", baseBlur: 22, baseOpacity: 0.5 },
};

export function compileGlow(
  universal: UniversalParams,
  ext: GlowExtensions,
): CompiledSlot[] {
  const { intensity, depthScale } = universal;

  return SLOT_NAMES.map((name) => {
    const shape = SLOT_SHAPES[name];
    const blur = shape.baseBlur * ext.spreadMult * depthScale;
    const layer: CompiledLayer = {
      type: shape.type,
      x: 0,
      y: 0,
      blur,
      spread: 0,
      color: { ...ext.glowColor },
      opacity: shape.baseOpacity * intensity,
    };
    return { name, layers: [layer] };
  });
}
