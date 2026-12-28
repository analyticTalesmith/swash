/**
 * Color name → OKLCH resolver.
 * Takes a text input like "dusty rose" or "midnight blue" and returns
 * the closest matching color from a dictionary of ~31,898 named colors.
 *
 * Strategy: exact match (O(1) map lookup) → fuzzy match (Fuse.js).
 * The index is built lazily on first use and cached for the session.
 *
 * Data: color-name-list (full 31K community-curated set).
 * The resolver accepts any {name, hex}[] array, so a smaller subset
 * (e.g., bestof at 4,926) can be passed to the constructor.
 */

import Fuse from "fuse.js";

// Bundled local copy of color-name-list's full dataset (~31,898 entries,
// ~1.2MB). Same rationale as ramp/findClosestName.ts: the upstream package's
// `exports` field maps CJS resolution to a UMD bundle that crashes under
// Node 24's ESM-from-CJS loader, breaking the Functions emulator. JSON
// resolves uniformly across vite, vitest, and the Functions runtime.
// To refresh: `cp node_modules/color-name-list/dist/colornames.json src/lib/data/color-name-list-full.json`
// Relative path (not @/-aliased) so functions/tsc compiles it to a runnable
// `require("../data/...")` rather than an unresolvable `require("../../...")`.
import fullColorList from "../data/color-name-list-full.json";

import type { OklchColor } from "./colorScience";
import { hexToOklch as hexToOklchCanonical } from "./colorScience";

// ── Public types ─────────────────────────────────────────────────────

/** A single entry in the color dictionary. */
export interface ColorEntry {
  name: string;
  hex: string;
}

/** Result of resolving a color name. */
export interface ColorNameMatch {
  /** The matched color name from the dictionary. */
  name: string;
  /** Hex value (e.g., "#b56f76"). */
  hex: string;
  /** OKLCH color ready for the recipe engine. */
  oklch: OklchColor;
  /** Match confidence: 1.0 = exact, 0–1 = fuzzy (higher = better). */
  confidence: number;
  /** Whether this was an exact (case-insensitive) match. */
  exact: boolean;
}

// ── Color conversion ─────────────────────────────────────────────────

// Re-exports from colorScience for backward compat. The canonical
// implementation lives there now so importers can reach it without
// pulling the 400KB color-name-list bundle.
export { hexToOklchCanonical as hexToOklch };

// ── Resolver class ───────────────────────────────────────────────────

/**
 * Lazy-initialized color name resolver.
 * Builds an exact-match map and a Fuse.js fuzzy index on first use.
 * Reusable: call resolve() or search() repeatedly after construction.
 */
export class ColorNameResolver {
  private exactMap: Map<string, ColorEntry> | null = null;
  private fuseIndex: Fuse<ColorEntry> | null = null;
  private readonly colors: ColorEntry[];

  constructor(colors?: ColorEntry[]) {
    this.colors = colors ?? fullColorList;
  }

  /** Get the number of colors in the dictionary. */
  get size(): number {
    return this.colors.length;
  }

  /**
   * Resolve a single color name to its best match.
   * Returns null if no reasonable match is found.
   *
   * @param input  - Color name to look up (e.g., "dusty rose")
   * @param minConfidence - Minimum fuzzy confidence to accept (default 0.4)
   */
  resolve(input: string, minConfidence = 0.4): ColorNameMatch | null {
    const trimmed = input.trim();
    if (!trimmed) return null;

    // Try exact match first (O(1))
    const exact = this.getExactMap().get(trimmed.toLowerCase());
    if (exact) {
      return {
        name: exact.name,
        hex: exact.hex,
        oklch: hexToOklchCanonical(exact.hex),
        confidence: 1.0,
        exact: true,
      };
    }

    // Fall back to fuzzy search
    const results = this.getFuseIndex().search(trimmed, { limit: 1 });
    if (results.length === 0) return null;

    const top = results[0];
    // Fuse.js score: 0 = perfect match, 1 = no match. Invert for confidence.
    const confidence = 1 - (top.score ?? 1);
    if (confidence < minConfidence) return null;

    return {
      name: top.item.name,
      hex: top.item.hex,
      oklch: hexToOklchCanonical(top.item.hex),
      confidence,
      exact: false,
    };
  }

  /**
   * Search for multiple color name matches (for autocomplete / suggestions).
   * Returns up to `limit` results sorted by relevance.
   */
  search(input: string, limit = 8): ColorNameMatch[] {
    const trimmed = input.trim();
    if (!trimmed) return [];

    const results = this.getFuseIndex().search(trimmed, { limit });
    return results.map((r) => ({
      name: r.item.name,
      hex: r.item.hex,
      oklch: hexToOklchCanonical(r.item.hex),
      confidence: 1 - (r.score ?? 1),
      exact: r.score === 0,
    }));
  }

  // ── Lazy initialization ────────────────────────────────────────────

  private getExactMap(): Map<string, ColorEntry> {
    if (!this.exactMap) {
      this.exactMap = new Map();
      for (const entry of this.colors) {
        this.exactMap.set(entry.name.toLowerCase(), entry);
      }
    }
    return this.exactMap;
  }

  private getFuseIndex(): Fuse<ColorEntry> {
    if (!this.fuseIndex) {
      this.fuseIndex = new Fuse(this.colors, {
        keys: ["name"],
        // Tuned for color name search:
        // - threshold 0.35 rejects poor matches while allowing typos
        // - ignoreLocation lets "blue" match "Midnight Blue" (not just prefix)
        // - minMatchCharLength 2 avoids single-char noise in a 31K dictionary
        // - useExtendedSearch false keeps the API simple (no special syntax)
        threshold: 0.35,
        distance: 200,
        includeScore: true,
        ignoreLocation: true,
        minMatchCharLength: 2,
      });
    }
    return this.fuseIndex;
  }
}

// ── Default singleton ────────────────────────────────────────────────

let defaultResolver: ColorNameResolver | null = null;

/**
 * Get the shared default resolver (full 31K colors, lazy-initialized).
 * Use this for one-off lookups. For batch operations or custom
 * dictionaries, construct a ColorNameResolver directly.
 */
export function getDefaultResolver(): ColorNameResolver {
  if (!defaultResolver) {
    defaultResolver = new ColorNameResolver();
  }
  return defaultResolver;
}

/**
 * Convenience: resolve a color name using the default dictionary.
 * Returns null if no match found above the confidence threshold.
 */
export function resolveColorName(
  input: string,
  minConfidence?: number,
): ColorNameMatch | null {
  return getDefaultResolver().resolve(input, minConfidence);
}

/**
 * Convenience: search for color name matches (autocomplete).
 */
export function searchColorNames(
  input: string,
  limit?: number,
): ColorNameMatch[] {
  return getDefaultResolver().search(input, limit);
}
