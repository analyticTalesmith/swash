# 0014: Sectors say how far an aesthetic goes; both are our own synthesis

**Status:** accepted, 2026-12-12 (owner). The owner's reasons: industry and audience information is where to say
how to use an aesthetic properly, without going very niche; sector entries are encodings the library retrieves to
inform staff-level design work. Extends
[0013](0013-aesthetics-are-our-own-design-synthesis.md) to sector entries.

## Context

Aesthetic kits said in prose which industries they suit and are "wrong for". Trials on 2026-12-12 showed the
designer needs something else: when a client picks vaporwave for a bank, "wrong for finance" gives no help,
while knowing which parts of a banking screen must stay plain lets the aesthetic carry more and the screen work
better.

## Options

1. **Keep fit in each kit's prose.** 148 kits each guessing at every industry, and nothing on how to use an
   aesthetic where it is unusual.
2. **Niche industry entries** ("luxury hospital", "children's education"): a combinatorial list, never complete.
3. **About ten broad sectors, each with pressures and protected and expressive zones; aesthetics carry fit as
   front matter** (chosen).

## Decision

- **A `sector` kind** in the corpus. Each entry gives its pressures (stakes, pace, breadth, tone), its protected
  zones (kept plain whatever the aesthetic), its expressive zones, and how far an aesthetic can go there.
- **One rule joins them:** an aesthetic's level (a touch, themed, immersive) applies to the expressive zones; the
  protected zones stay plain and legible.
- **Aesthetics carry `fit` front matter** (sectors, mood, weight), indexed for search. Their prose no longer
  says what they suit or are wrong for; a harm-based caution stays as "Handle with care".
- **Sectors are our own synthesis** and need no sources register, as aesthetics (0013).

## Consequences

- A request like "something hopeful for a health app" finds aesthetics by keyword, and the health sector says how
  to apply them. Users and Claude can still override either: these are encodings that inform the designer.
- A new aesthetic needs only its front matter to work with every sector.
- Sector boundaries are judgement calls (a pharmacy shop is health and commerce); entries name both where it
  matters.
