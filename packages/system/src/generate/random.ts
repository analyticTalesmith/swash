// From ../prism src/data/random.ts at e84c223.
/**
 * Numbers in [0, 1) from a seed: the same seed gives the same sequence. Each step mixes its bits
 * (the mulberry32 generator), so nearby seeds such as 1, 2 and 3 start far apart; a plain
 * multiply-and-add generator made their first numbers almost equal, and every draw began alike.
 */
export function seededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let mixed = state;
    mixed = Math.imul(mixed ^ (mixed >>> 15), mixed | 1);
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}
