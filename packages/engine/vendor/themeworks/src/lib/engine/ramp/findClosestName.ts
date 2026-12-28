/**
 * findClosestName — reverse lookup against color-name-list bestOf (~4,926).
 * Returns the curated name nearest to the input OKLCH by Euclidean distance
 * in OKLCH space, plus a slugified CSS-safe variant for token use.
 *
 * Forward lookup (string → color) uses the full 31K list and lives in
 * colorNameResolver.ts. Reverse lookup uses bestOf to avoid noise like
 * "Tropical Sunset Saunter."
 *
 * Spec: .claude/docs/planning/tools/ramp.md §6.3.
 */

import { differenceEuclidean } from "culori";

// Bundled local copy of color-name-list's bestOf dataset (~4,926 entries,
// ~190KB). We ship our own copy rather than importing from the upstream
// package because the package's `exports` field maps the `bestof` subpath's
// CJS resolution to a UMD bundle that crashes under Node 24's ESM-from-CJS
// loader (`(global||self).colorNameList = …` with undefined `global`),
// breaking the Functions emulator on Node 24 hosts. JSON resolves uniformly
// across vite, vitest, and the Functions runtime regardless of Node version.
// To refresh: `cp node_modules/color-name-list/dist/colornames.bestof.json src/lib/data/color-name-list-bestof.json`
// Relative path (not @/-aliased) so functions/tsc compiles it to a runnable
// `require("../../data/...")` rather than an unresolvable `require("../../../...")`.
import bestOfColors from "../../data/color-name-list-bestof.json";

import { hexToOklch, type OklchColor } from "../colorScience";

export interface ClosestNameMatch {
  name: string;
  slug: string;
  hex: string;
  deltaE: number;
}

interface IndexedColor {
  name: string;
  hex: string;
  l: number;
  c: number;
  h: number;
}

let cachedIndex: IndexedColor[] | null = null;

function buildIndex(): IndexedColor[] {
  const colors = bestOfColors as Array<{ name: string; hex: string }>;
  return colors.map((c) => {
    const oklch = hexToOklch(c.hex);
    return { name: c.name, hex: c.hex, l: oklch.l, c: oklch.c, h: oklch.h };
  });
}

/**
 * Convert any human-readable label into a CSS-safe identifier.
 * Rules: lowercase, kebab-case, strip non-alnum, drop leading digits,
 * collapse and trim dashes.
 */
export function slugifyName(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^[-0-9]+/, "")
    .replace(/-+$/, "");
}

const oklchDistance = differenceEuclidean("oklch");

export function findClosestName(input: OklchColor): ClosestNameMatch | null {
  if (cachedIndex === null) {
    cachedIndex = buildIndex();
  }
  if (cachedIndex.length === 0) return null;

  const inputCulori = {
    mode: "oklch" as const,
    l: input.l,
    c: input.c,
    h: input.h,
  };

  let best: IndexedColor | null = null;
  let bestDist = Infinity;

  for (const entry of cachedIndex) {
    const candidate = {
      mode: "oklch" as const,
      l: entry.l,
      c: entry.c,
      h: entry.h,
    };
    const dist = oklchDistance(inputCulori, candidate);
    if (dist < bestDist) {
      bestDist = dist;
      best = entry;
    }
  }

  if (!best) return null;

  return {
    name: best.name,
    slug: slugifyName(best.name),
    hex: best.hex,
    deltaE: bestDist,
  };
}
