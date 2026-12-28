// From ../themeworks src/lib/engine/palette/semanticZones.ts and uniqueness.ts at 4a7aa7b (MIT, the same
// author): the semantic families and the collision rule, adapted to the colour generator. ThemeWorks draws each
// semantic hue at random inside its band and resolves collisions among every slot of a palette; here each
// family starts at its center (the generator is seeded only for the accent). The pinned colors are the brand and
// any semantic color the person set by hand; the accent comes before every semantic color in ThemeWorks' slot
// order, so a semantic color the generator places yields to all of them. A set color is never moved; its clashes
// are reported, as ThemeWorks flags two pinned colors that collide. Left out: the named sub-zones and the draw.
import { TABLES } from './tables';

export type Meaning = keyof typeof TABLES.semantic;

/** A color already placed, that a semantic color must keep clear of. */
export interface Placed {
  name: string;
  hue: number;
  chroma: number;
  /** The person's own color (the brand, or a semantic color they set), which a placed one clears first. */
  pinned: boolean;
}

/** Short-arc distance between two hues, in degrees from 0 to 180. */
function hueDistance(a: number, b: number): number {
  return Math.abs(((a - b + 540) % TABLES.circle) - 180);
}

/** The collision distance for a pair, widened when both are saturated (uniqueness.ts `effectiveThreshold`). */
function collisionDistance(a: number, b: number, chromaA: number, chromaB: number): number {
  const { boost, lowChroma, highChroma } = TABLES.collision;
  const t = Math.max(
    0,
    Math.min(1, (Math.min(chromaA, chromaB) - lowChroma) / (highChroma - lowChroma)),
  );
  return Math.max(a, b) * (1 + boost * t);
}

/**
 * The hue of each core semantic color. The colors the person set (`set`) keep their hues and are checked against
 * the brand, the accent and each other, each clash described in `clashes`. The rest are placed after them in
 * ThemeWorks' slot order: one nearer than the collision distance to any color placed before it moves to whichever
 * edge of its own family keeps the most room, clearing the pinned colors first and then every other; each move is
 * described in `moves`, with any clash its family cannot clear.
 */
export function semanticHues(
  placed: Placed[],
  set: Partial<Record<Meaning, { hue: number; chroma: number }>>,
): {
  hues: Record<Meaning, number>;
  moves: Partial<Record<Meaning, string>>;
  clashes: string[];
} {
  // A grey brand or accent has no hue a semantic color could be mistaken for (`achromatic`, as for the neutrals).
  const slots = placed
    .filter((p) => p.chroma >= TABLES.achromatic)
    .map((p) => ({ ...p, collision: TABLES.collision.brand }));
  type Slot = (typeof slots)[number];
  const near = (collision: number, chroma: number, anchor: Slot) =>
    collisionDistance(collision, anchor.collision, chroma, anchor.chroma);
  const names = (list: Slot[]) =>
    list.map((a) => `the ${a.name} (hue ${Math.round(a.hue)})`).join(' and ');
  const hues = {} as Record<Meaning, number>;
  const moves: Partial<Record<Meaning, string>> = {};
  const clashes: string[] = [];
  const meanings = Object.keys(TABLES.semantic) as Meaning[];
  for (const meaning of meanings) {
    const given = set[meaning];
    if (!given) continue;
    hues[meaning] = given.hue;
    // A grey set by hand has no hue to clash with, as for a grey brand.
    if (given.chroma < TABLES.achromatic) continue;
    const { collision } = TABLES.semantic[meaning];
    const clashed = slots.filter(
      (anchor) => hueDistance(given.hue, anchor.hue) < near(collision, given.chroma, anchor),
    );
    if (clashed.length > 0)
      clashes.push(
        `${meaning} was set by hand to hue ${Math.round(given.hue)}, near ${names(clashed)}; it is kept as set: tell them apart by an icon or a word, or choose another`,
      );
    slots.push({ name: meaning, hue: given.hue, chroma: given.chroma, pinned: true, collision });
  }
  for (const meaning of meanings) {
    if (set[meaning]) continue;
    const family = TABLES.semantic[meaning];
    // A placed semantic color takes most of the chroma the screen can show, so it counts as saturated.
    const chroma = TABLES.collision.highChroma;
    const clashes = (hue: number) =>
      slots.filter(
        (anchor) => hueDistance(hue, anchor.hue) < near(family.collision, chroma, anchor),
      );
    // How far a hue clears its tightest neighbor among `among`; negative while it still clashes.
    const room = (hue: number, among = slots) =>
      Math.min(
        Infinity,
        ...among.map(
          (anchor) => hueDistance(hue, anchor.hue) - near(family.collision, chroma, anchor),
        ),
      );
    // A clash with a pinned color counts first, so when no edge clears everything (a family that sits between
    // the brand and an analogous accent) the semantic color still keeps off the brand.
    const pinnedClash = (hue: number) =>
      Math.min(
        0,
        room(
          hue,
          slots.filter((anchor) => anchor.pinned),
        ),
      );
    let hue = family.center;
    const clashed = clashes(hue);
    if (clashed.length > 0) {
      // ThemeWorks moves away from one color at a time, so a second move could undo the first and land on the
      // brand; judging both edges against every color placed so far can't.
      const [low, high] = [family.center - family.range, family.center + family.range].map(
        (h) => (h + TABLES.circle) % TABLES.circle,
      ) as [number, number];
      const better = (a: number, b: number) =>
        pinnedClash(a) !== pinnedClash(b) ? pinnedClash(a) > pinnedClash(b) : room(a) >= room(b);
      hue = better(low, high) ? low : high;
      const still = clashes(hue);
      moves[meaning] =
        `${meaning} moved from hue ${family.center} to ${Math.round(hue)}, the far edge of its family, away from ${names(clashed)}` +
        (still.length > 0
          ? `; it is still near ${names(still)}, as near as its family allows: tell it apart by its icon or word`
          : '');
    }
    hues[meaning] = hue;
    slots.push({ name: meaning, hue, chroma, pinned: false, collision: family.collision });
  }
  return { hues, moves, clashes };
}
