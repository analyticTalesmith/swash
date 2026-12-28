# 0013: Aesthetics are our own design synthesis, with no sources register

**Status:** accepted, 2026-12-12 (owner; the direction, that aesthetics become our own synthesis, was given
2026-12-11). Supersedes
[0012](0012-library-content-is-original-synthesis.md) for aesthetic entries only; 0012 still governs every
other kind.

## Context

ADR 0012 asks every library entry to draw on at least two registered sources and to pass a check against local
copies of them. For UX entries that is right: they make factual claims (a tree is one Tab stop) whose source a
reader may need.

An aesthetic is different. It is a public style that a designer carries in their head: what it believes and
feels like, where it fits, and what makes it recognisably itself. No one source holds that; the value is the
synthesis. Solarpunk is not "steampunk with suns" but hope, nurture, growth, care and community made visible. A
fintech wants clean, consistent and modern long before it wants vaporwave. Neo-brutalism is its thick black
borders and hard offset shadows; vaporwave is its cyan and magenta on white, with marble.

Today's 121 entries fix hex values and font names in nearly every case and bunch on the same few palettes, and
their registers mostly cite pages confirming what any designer knows. A spike found that naming
the goal and what success looks like beats prescribing values.

## Options

1. **Keep 0012 for aesthetics** and extend the format. Costs a register and two fetchable sources per entry for
   knowledge that is common design practice.
2. **Own synthesis, registers kept as an optional safety net**, so the check still compares against any source
   on file. Keeps a mechanical catch for echoed wording, but keeps registers that the rewrite no longer draws on.
3. **Own synthesis, no register** (chosen).

## Decision

- **An aesthetic entry is our own synthesis.** We read widely for inspiration and write what makes the aesthetic
  itself: its spirit, the tones and products it fits, and everything that iconically marks it.
- **A small required core, then whatever is iconic.** Every entry gives the spirit, the fit, a colour
  commitment, how it carries across media, and what success looks like. Beyond that there is no checklist: an
  entry encodes whatever makes that aesthetic recognisable, from a mood to a specific border, shadow, motif or
  element, as concretely as the aesthetic itself is.
- **Intent over values, except where the values are the identity.** Fixed colours, typefaces or dimensions appear
  only where the aesthetic is recognised by them; elsewhere the entry says what they must achieve, so Claude can
  work with the user's own brand.
- **No sources register for aesthetics,** and no minimum source count. The originality check stops requiring one
  for the `aesthetics` kind. 0012's other rules still hold: no copied wording, examples or images, and a reviewer
  reads each entry.

## Consequences

- Writing an aesthetic is design work, not citation work; the aesthetics become a distinct part of the product.
- Nothing mechanical catches an aesthetic that echoes a page's wording. Accepted: entries are written fresh in a
  new structure, and review reads each one.
- The existing aesthetic registers no longer describe their entries once rewritten, and are removed with them.
- **Revisit when** an aesthetic is found echoing a source, or Swash becomes commercial (with 0012's review of the
  remaining registers).
