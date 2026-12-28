/**
 * Seed-deterministic PRNG (mulberry32).
 * Given the same seed, produces the identical sequence of pseudorandom
 * values across all platforms. Used by the recipe and blend engines
 * to ensure deterministic output from seed + encoding inputs.
 */

/** Create a seeded PRNG using the mulberry32 algorithm. */
export function createPRNG(seed: number): () => number {
  let s = seed | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Generate a random number in [min, max) using a PRNG function. */
export function randomInRange(
  rng: () => number,
  min: number,
  max: number,
): number {
  return min + rng() * (max - min);
}
