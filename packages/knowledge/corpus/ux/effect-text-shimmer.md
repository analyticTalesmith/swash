---
id: effect-text-shimmer
name: Text Shimmer Effect
summary: A light band that sweeps across a headline or short label.
scope: pattern
appliesTo:
  - text shimmer
  - shimmer
  - shine
  - gradient sweep
  - glint
  - animated headline
  - light sweep
requirements:
  - id: ship-the-stylesheet
    rule: "Use a stylesheet linked after the kit's tokens and mark the text element `data-effect=\"text-shimmer\"`. It paints the text with a `background-clip: text` gradient of `var(--foreground)` and a moving band, sweeping left to right every 3.2 s, and its keyframes are named `effect-text-shimmer-sweep`."
    when: A brief or aesthetic asks for a shimmering, shining or glinting headline.
  - id: band-must-contrast-with-the-text
    rule: The band is `var(--effect-shimmer-band)`, which defaults to `var(--primary)`. It must differ clearly in lightness from the text colour, otherwise nothing is visible during the sweep. After linking the file, look at the rendered text mid-sweep; if the band is close to `var(--foreground)`, set `--effect-shimmer-band` on the element to `var(--accent)` or a `color-mix()` of kit tokens that is clearly lighter or darker than the text. Use it on short text (a headline or label), not on paragraphs. The band replaces the text colour at its brightest frame and the text is `var(--foreground)` elsewhere, so both `var(--foreground)` and the band colour must keep 4.5:1 against the background behind the text; the band is the dimmest point to check. If it does not, choose another band token or use no shimmer. In forced-colors mode the effect is dropped and the text keeps the system text colour.
    when: Choosing the band colour, or reviewing a shimmer that looks like nothing is moving.
  - id: reduced-motion-keeps-plain-text
    rule: "The stylesheet applies the transparent text fill, the gradient and the animation only inside `@media (prefers-reduced-motion: no-preference)`. Outside it the text is plain `var(--foreground)`, so it is always readable. Do not move those declarations out of the media query, and do not override `colour` on the element in a way that loses contrast with the background."
    when: Adding the effect to a page, or reviewing it for accessibility.
defining:
  - ship-the-stylesheet
  - band-must-contrast-with-the-text
  - reduced-motion-keeps-plain-text
---

## About

Mark the element with data-effect="text-shimmer". Motion only under no-preference; reduced motion keeps plain text.
