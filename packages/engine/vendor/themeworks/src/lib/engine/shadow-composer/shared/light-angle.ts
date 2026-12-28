/**
 * Light angle → shadow vector conversion.
 *
 * Light angle is in standard math degrees (0° = east, 90° = north, 135° = NW
 * "top-left", 180° = west, 270° = south). Shadow falls in the direction
 * OPPOSITE the light. CSS box-shadow x is right-positive, y is DOWN-positive,
 * so the y math is flipped at the boundary.
 *
 * `shadowVector` returns a UNIT vector (scaled by `depthScale`); consumers
 * multiply by their slot's px magnitude. This keeps mechanism math
 * independent of the universal depth-scale multiplier.
 */

const DEG_TO_RAD = Math.PI / 180;

/** Normalize to `[0, 360)`. Handles negatives and the 360 → 0 collapse. */
export function normalizeAngle(angleDeg: number): number {
  return ((angleDeg % 360) + 360) % 360;
}

export interface ShadowVector {
  dx: number;
  dy: number;
}

/**
 * Convert light angle + depth scale into a shadow direction vector.
 *
 * The vector points in the direction the shadow is cast (away from the
 * light). Magnitude equals `depthScale` (default 1.0); multiply by your
 * slot's base offset in px to get the final CSS x/y offset.
 *
 * Math: math angle θ → math direction (cos θ, sin θ). Light at θ casts
 * shadow at θ + 180° → math direction (−cos θ, −sin θ). CSS y is flipped
 * relative to math y, so CSS dy = +sin θ.
 */
export function shadowVector(angleDeg: number, depthScale = 1): ShadowVector {
  const rad = normalizeAngle(angleDeg) * DEG_TO_RAD;
  return {
    dx: -Math.cos(rad) * depthScale,
    dy: Math.sin(rad) * depthScale,
  };
}
