---
id: effect-torn-edge
name: Torn Paper Edge Effect
summary: A written recipe for a torn, ripped-paper bottom edge on a hero or card.
scope: pattern
appliesTo:
  - torn edge
  - torn paper
  - ripped paper
  - paper tear
  - jagged edge
  - deckle edge
  - clip-path
  - zine
  - collage
requirements:
  - id: irregular-fixed-polygon
    rule: "Clip a pseudo-element that holds the paper colour (`::before`, `position: absolute; inset: 0; z-index: -1`, on a parent with `position: relative; isolation: isolate; overflow: visible; background: transparent`) with a `clip-path: polygon(0 0, 100% 0, 100% calc(100% - 9px), 96% calc(100% - 11px), 92% calc(100% - 13px), 88% calc(100% - 10px), 84% calc(100% - 7px), 80% calc(100% - 8px), 76% calc(100% - 6px), 72% calc(100% - 9px), 68% calc(100% - 12px), 64% calc(100% - 14px), 60% calc(100% - 13px), 56% calc(100% - 10px), 52% calc(100% - 8px), 48% calc(100% - 11px), 44% calc(100% - 7px), 40% calc(100% - 6px), 36% calc(100% - 9px), 32% calc(100% - 12px), 28% calc(100% - 10px), 24% calc(100% - 13px), 20% calc(100% - 14px), 16% calc(100% - 11px), 12% calc(100% - 8px), 8% calc(100% - 7px), 4% calc(100% - 10px), 0 calc(100% - 12px))` whose bottom edge uses 20 or more points with uneven heights between 6 px and 14 px above the bottom, never two neighbours at the same height and never a strict high-low alternation (the heights below run in short rises and falls of two or three points, like a real tear). Use these authored values as written, they are fixed (no randomness): `clip-path: polygon(0 0, 100% 0, 100% calc(100% - 9px), 96% calc(100% - 14px), 92% calc(100% - 6px), 88% calc(100% - 12px), 84% calc(100% - 7px), 80% calc(100% - 13px), 76% calc(100% - 8px), 72% calc(100% - 14px), 68% calc(100% - 6px), 64% calc(100% - 11px), 60% calc(100% - 7px), 56% calc(100% - 13px), 52% calc(100% - 9px), 48% calc(100% - 6px), 44% calc(100% - 12px), 40% calc(100% - 8px), 36% calc(100% - 14px), 32% calc(100% - 7px), 28% calc(100% - 11px), 24% calc(100% - 6px), 20% calc(100% - 13px), 16% calc(100% - 9px), 12% calc(100% - 14px), 8% calc(100% - 7px), 4% calc(100% - 12px), 0 calc(100% - 8px))`. Horizontal steps are percentages, so the tear scales to any width."
    when: Giving the bottom edge of a hero, card or section a torn, ripped or deckled paper look.
  - id: shadow-follows-the-clip
    rule: "`clip-path` cuts off `box-shadow` on the same element, so put the shadow on the parent as a `filter: drop-shadow()`, which follows the clipped pseudo-element's silhouette. A filter on the parent also shadows the text and other content inside it, so when the content must stay unshadowed put the filter on a wrapper that holds only the paper layer (the clipped pseudo-element or an empty element) and keep the content outside that wrapper. Keep it a thin soft band that lifts the paper: one or two layers, for example `drop-shadow(0 7px 3px X) drop-shadow(0 12px 10px Y)` where X and Y are `color-mix(in oklch, var(--foreground) 35%, transparent)` and `color-mix(in oklch, var(--foreground) 20%, transparent)`. A large offset, a hard edge or one opaque layer reads as a dark stripe under the tear, which is the failure to avoid. Give the parent extra bottom padding (the existing padding plus about 16 px) so the content stays clear of the tear and the shadow has room."
    when: Making the torn paper look lifted above the page rather than printed flat.
  - id: paper-colour-from-tokens
    rule: Fill the paper with `var(--card, var(--background))` and take any shadow colour from tokens with `color-mix()`; write no raw colour values. The page background shows through the tear, so set the page or section background to a token that differs from the card (for example `color-mix(in oklch, var(--background) 82%, var(--foreground))`), otherwise the tear is invisible.
    when: Choosing the paper and shadow colours for a torn edge.
  - id: tear-fits-at-375px
    rule: Render the torn element at 1280 px and 375 px and check there is no horizontal scrolling, the content does not touch the tear, and the tear still reads as irregular at the narrow width. The polygon uses percentages and pixel offsets, so it needs no media query; if the tear looks too coarse on a very wide hero, add a second copy of the same polygon rather than stretching the offsets.
    when: Before calling a torn edge done.
defining:
  - irregular-fixed-polygon
  - shadow-follows-the-clip
  - paper-colour-from-tokens
  - tear-fits-at-375px
---

## About

Built from the name alone it comes out as a regular sawtooth; this recipe gives the fixed irregular polygon, the shadow technique that follows the clipped edge, and the checks that separate a convincing tear from a zigzag. Plain CSS, nothing sampled or seeded.
