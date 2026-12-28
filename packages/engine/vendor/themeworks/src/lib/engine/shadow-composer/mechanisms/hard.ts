/**
 * Hard mechanism compiler.
 *
 * Single-direction sharp offset, zero blur, opacity = intensity. Reads as
 * "ink" / printed shadow — neobrutalist staple. Canonical Hard uses pure
 * black `oklch(0 0 0)` (spec §4.1.2), but `ext.inkColor` exposes the knob so
 * chromatic-hard variants (red ink, blue ink, …) can be authored without
 * per-slot overrides.
 *
 * Inset elevation slots emit `inset` layers using the same direction as outer
 * (subtle pressed look); the per-slot opacity multipliers below soften them
 * so a mid-intensity Hard system doesn't paint solid black bars on inputs.
 *
 * `offsetPx` is the base offset for raised-1 (the canonical "card" slot);
 * other slots scale by per-slot multipliers. Light angle drives direction.
 * `direction = "detached"` substitutes `detachedAngle` for the universal one.
 */

import type {
  CompiledLayer,
  CompiledSlot,
  HardExtensions,
  SlotName,
  UniversalParams,
} from "../types";
import { SLOT_NAMES } from "../types";
import { shadowVector } from "../shared/light-angle";

interface SlotShape {
  type: "outer" | "inset";
  /** Multiplier on the universal `offsetPx`. raised-1 is the 1.0 anchor. */
  offsetMult: number;
  /** Multiplier on `intensity` for the layer's opacity. */
  opacityMult: number;
}

const SLOT_SHAPES: Record<SlotName, SlotShape> = {
  "inset-1": { type: "inset", offsetMult: 0.25, opacityMult: 0.5 },
  "inset-2": { type: "inset", offsetMult: 0.5, opacityMult: 0.6 },
  "raised-1": { type: "outer", offsetMult: 1.0, opacityMult: 1.0 },
  "raised-2": { type: "outer", offsetMult: 1.5, opacityMult: 1.0 },
  "float-1": { type: "outer", offsetMult: 1.5, opacityMult: 1.0 },
  "float-2": { type: "outer", offsetMult: 2.5, opacityMult: 1.0 },
};

/** Pure black — Hard's canonical "ink" color (spec §4.1.2). */
export const HARD_DEFAULT_INK = { l: 0, c: 0, h: 0 } as const;

export function compileHard(
  universal: UniversalParams,
  ext: HardExtensions,
): CompiledSlot[] {
  const { lightAngle, intensity, depthScale } = universal;
  const angle =
    ext.direction === "detached" && typeof ext.detachedAngle === "number"
      ? ext.detachedAngle
      : lightAngle;
  const vector = shadowVector(angle, depthScale);

  return SLOT_NAMES.map((name) => {
    const shape = SLOT_SHAPES[name];
    const offset = ext.offsetPx * shape.offsetMult;
    const layer: CompiledLayer = {
      type: shape.type,
      x: vector.dx * offset,
      y: vector.dy * offset,
      blur: 0,
      spread: 0,
      color: { ...ext.inkColor },
      opacity: intensity * shape.opacityMult,
    };
    return { name, layers: [layer] };
  });
}
