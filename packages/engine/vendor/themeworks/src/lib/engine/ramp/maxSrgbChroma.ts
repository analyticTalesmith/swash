/**
 * maxSrgbChroma — for a given OKLCH (L, H), return the maximum chroma
 * that fits inside the sRGB gamut. Used by the saturation curve when
 * running in "gamut-target" mode: a node value of 1.0 means "exactly at
 * the sRGB boundary at this L and H," matching how Tailwind/Radix
 * compute their reference ramps.
 *
 * Implementation: ask the colorScience seam (gamutMapToSrgb) to clamp a
 * high-chroma OKLCH down to the sRGB boundary while preserving L and H,
 * then read back the resulting chroma. The clamped result IS the max
 * sRGB-safe chroma for that (L, H) pair — culori's clampChroma (wrapped by
 * gamutMapToSrgb) is exactly this binary search.
 *
 * Cached per (L, H) bucket: rounding L to 0.001 and H to 0.5° gives
 * ~720,000 unique buckets, of which we'll touch tens to hundreds in
 * practice. Cache hits cost a Map lookup; misses cost the chroma search.
 *
 * Spec: .claude/docs/planning/tools/ramp.md §5.
 */

import { gamutMapToSrgb } from "../colorScience";

const cache = new Map<string, number>();

/** Quantize a key for stable cache lookups. */
function bucketKey(L: number, H: number): string {
  const lQ = Math.round(L * 1000);
  const hQ = Math.round(H * 2);
  return `${lQ}|${hQ}`;
}

export function maxSrgbChroma(L: number, H: number): number {
  if (!Number.isFinite(L) || !Number.isFinite(H)) return 0;
  const key = bucketKey(L, H);
  const cached = cache.get(key);
  if (cached !== undefined) return cached;

  // Start from a high-chroma OKLCH (above any plausible gamut) and let
  // the seam's binary search find the largest C that fits sRGB.
  const max = gamutMapToSrgb({ l: L, c: 0.5, h: H }).c;
  cache.set(key, max);
  return max;
}

/** Test/utility hook to drop the per-bucket cache (e.g. between vitest specs). */
export function _resetMaxSrgbChromaCache(): void {
  cache.clear();
}
