---
id: page-rhythm-and-grouping
name: Page Rhythm & Grouping
summary: "How a screen's content is grouped and spaced so it reads as composed: related content sits close, unrelated content sits apart, and a new section announces itself through space and a change of surface, rule or type."
scope: pattern
appliesTo:
  - rhythm
  - grouping
  - proximity
  - white space
  - whitespace
  - spacing
  - section
  - scattered
  - information architecture
  - layout
  - density
  - gestalt
  - screen planning
  - contrasting band
  - long page
requirements:
  - id: group-by-relation
    rule: "Before laying out a screen, list its content and cluster it by relation: items that answer the same question or act on the same object form one group. Place each group in one contiguous block, and order the groups by priority. Content that belongs to a group is never placed apart from it to fill space or balance a column. Give a group a single label, or none when the content explains itself; do not repeat the label as a heading and again on each item."
    when: Planning any screen, and again when a screen looks scattered.
  - id: proximity-spacing-ladder
    rule: "Set spacing by relationship from the token scale, in three rungs: within a group the smallest step, between groups one step up, between sections at least one more step up. Related content always sits closer than unrelated content, and no gap inside a group is larger than a gap between groups. Use a small number of steps and reuse them, so the same relationship gets the same gap everywhere on the screen and the page has a rhythm a reader can feel."
    when: Choosing margins, gaps and padding for a screen or a card.
  - id: section-break-signal
    rule: "Mark the start of a new section or a new type of component with more than space: use the larger gap plus one change of surface, rule, heading size or component form, so a reader sees that the information is new. Use at most one such signal per break; stacking a rule, a tinted band and a large heading on one boundary is noise. A boundary inside a group gets none of them."
    when: Where one section ends and another begins, and where the component type changes. On a long page, a run of similar light sections can be broken once by a full-width band of a different ground that carries the stats, one quote or the key ask.
  - id: density-is-an-input
    rule: "Read the brief's register before spacing the page: calm and spacious, balanced, dense, or maximalist. The register sets the base step; it does not change the ordering. A dense or maximalist brief keeps related content closer than unrelated content at smaller steps, and a hyper-dense or chaotic design is correct when the brief asks for it. When the brief names no register, use balanced and do not fill empty space with extra elements."
    when: Starting a screen, and when a request mentions dense, busy, maximalist, minimal or airy.
defining:
  - group-by-relation
  - proximity-spacing-ladder
  - section-break-signal
  - density-is-an-input
fitsPages:
  - app
  - dashboard
  - docs
  - landing
  - form
---

## About

Applies to every screen; a dense or maximalist brief keeps the same ordering at smaller steps.
