/**
 * Skeuomorphic mechanism compiler — multi-light bevel system (spec §3.5).
 *
 * Each light contributes TWO layers per slot — a `bevel-light` toward the
 * light source (color = surface L+0.10 at C=0) and a `bevel-dark` away from
 * it (color = surface L-0.10 at C=0). `lightCount` (1/2/3) drives how many
 * lights:
 *
 *   1 — key only at L
 *   2 — key at L + rim at L+180°    (ratios 1.0, 0.4)
 *   3 — key at L + fill at L+120° + rim at L+240°    (ratios 1.0, 0.4, 0.25)
 *
 * `bevelDepth` (0–1) scales bevel offset and blur uniformly. `edgeHighlight`
 * scales bevel-light opacity across all lights (0 = invisible bevels, 1 =
 * full strength); bevel-dark opacity is fixed by intensity per spec.
 *
 * Stacking (CSS box-shadow paints first → on top):
 *   • `embossed` (default): bevel-light layers first (raised look), then
 *     bevel-dark, then drop layer (raised/float slots only).
 *   • `inset` (e.g., Engraved preset): bevel-dark first (pressed look), then
 *     bevel-light. Drop layer is omitted entirely.
 *
 * Inset-highlight (cross-cutting, raised/float-only) appended after bevel
 * layers via the shared helper.
 */

import type {
  CompiledLayer,
  CompiledSlot,
  SkeuomorphicExtensions,
  SlotName,
  UniversalParams,
} from "../types";
import { SLOT_NAMES } from "../types";
import { shadowVector } from "../shared/light-angle";
import { insetHighlightLayer } from "../shared/inset-highlight";
import { mixShadowColor } from "../shared/tint-resolver";

const BEVEL_OFFSET_BASE = 4; // px at bevelDepth=1
const BEVEL_BLUR_BASE = 6; // px at bevelDepth=1, depthScale=1
const BEVEL_LIGHT_BASE_OPACITY = 0.6; // before edgeHighlight scaling
const BEVEL_DARK_BASE_OPACITY = 0.5;

interface SlotShape {
  type: "outer" | "inset";
  /** Drop layer (raised/float only; inset slots zero-out via opacity=0). */
  drop: { offset: number; blur: number; opacity: number };
}

const SLOT_SHAPES: Record<SlotName, SlotShape> = {
  "inset-1": { type: "inset", drop: { offset: 0, blur: 0, opacity: 0 } },
  "inset-2": { type: "inset", drop: { offset: 0, blur: 0, opacity: 0 } },
  "raised-1": { type: "outer", drop: { offset: 4, blur: 8, opacity: 0.16 } },
  "raised-2": { type: "outer", drop: { offset: 10, blur: 20, opacity: 0.2 } },
  "float-1": { type: "outer", drop: { offset: 10, blur: 20, opacity: 0.2 } },
  "float-2": { type: "outer", drop: { offset: 20, blur: 40, opacity: 0.24 } },
};

interface LightDirection {
  /** Angle in math degrees (0° = east). */
  angle: number;
  /** Intensity ratio relative to key (key = 1.0). */
  ratio: number;
}

export function lightDirections(
  count: 1 | 2 | 3,
  keyAngle: number,
): LightDirection[] {
  if (count === 1) return [{ angle: keyAngle, ratio: 1.0 }];
  if (count === 2)
    return [
      { angle: keyAngle, ratio: 1.0 },
      { angle: keyAngle + 180, ratio: 0.4 },
    ];
  return [
    { angle: keyAngle, ratio: 1.0 },
    { angle: keyAngle + 120, ratio: 0.4 },
    { angle: keyAngle + 240, ratio: 0.25 },
  ];
}

export function compileSkeuomorphic(
  universal: UniversalParams,
  ext: SkeuomorphicExtensions,
): CompiledSlot[] {
  const { lightAngle, intensity, depthScale, surfaceColor, tint } = universal;
  const lights = lightDirections(ext.lightCount, lightAngle);
  const dropColor = mixShadowColor(tint, intensity);

  const bevelLightColor = {
    l: Math.min(1, surfaceColor.l + 0.1),
    c: 0,
    h: 0,
  };
  const bevelDarkColor = {
    l: Math.max(0, surfaceColor.l - 0.1),
    c: 0,
    h: 0,
  };

  return SLOT_NAMES.map((name) => {
    const shape = SLOT_SHAPES[name];
    const bevelLightLayers: CompiledLayer[] = [];
    const bevelDarkLayers: CompiledLayer[] = [];

    for (const dir of lights) {
      // shadowVector(angle) points the way shadow falls (away from light).
      // bevel-dark uses this direction; bevel-light is the inverse.
      const darkVec = shadowVector(dir.angle, depthScale);
      const lightVec = { dx: -darkVec.dx, dy: -darkVec.dy };
      const offsetMag = ext.bevelDepth * BEVEL_OFFSET_BASE;
      const blur = ext.bevelDepth * BEVEL_BLUR_BASE * depthScale;

      bevelLightLayers.push({
        type: shape.type,
        x: lightVec.dx * offsetMag,
        y: lightVec.dy * offsetMag,
        blur,
        spread: 0,
        color: { ...bevelLightColor },
        opacity:
          BEVEL_LIGHT_BASE_OPACITY * dir.ratio * intensity * ext.edgeHighlight,
      });
      bevelDarkLayers.push({
        type: shape.type,
        x: darkVec.dx * offsetMag,
        y: darkVec.dy * offsetMag,
        blur,
        spread: 0,
        color: { ...bevelDarkColor },
        opacity: BEVEL_DARK_BASE_OPACITY * dir.ratio * intensity,
      });
    }

    const layers: CompiledLayer[] = [];
    if (ext.reliefMode === "embossed") {
      layers.push(...bevelLightLayers, ...bevelDarkLayers);
      if (shape.type === "outer" && shape.drop.opacity > 0) {
        const keyVec = shadowVector(lightAngle, depthScale);
        layers.push({
          type: "outer",
          x: keyVec.dx * shape.drop.offset,
          y: keyVec.dy * shape.drop.offset,
          blur: shape.drop.blur * depthScale,
          spread: 0,
          color: dropColor,
          opacity: shape.drop.opacity * intensity,
        });
      }
    } else {
      // Inset relief — dark on top, light below. Drop layer omitted (spec §3.5).
      layers.push(...bevelDarkLayers, ...bevelLightLayers);
    }

    const ih = insetHighlightLayer(ext.insetHighlight, surfaceColor, name);
    if (ih) layers.push(ih);

    return { name, layers };
  });
}
