---
id: effect-stamp-seal
name: Stamp Seal Effect
summary: A generic round ink stamp with a double worn ring and a short tilted word.
scope: pattern
appliesTo:
  - stamp seal
  - rubber stamp
  - approved stamp
  - ink stamp
  - seal
  - badge
  - paid stamp
  - draft stamp
requirements:
  - id: ship-the-stylesheet
    rule: "Use a stylesheet linked after the kit's tokens and mark one element `data-effect=\"stamp-seal\"`. The ring art is an alpha-only inline SVG mask painted in `currentColor`, which the stylesheet sets from `var(--primary)`; to change the ink, set `colour` on the element to another shadcn token such as `var(--destructive)`. Do not add raw colours. The word is drawn at full strength, so the ink token must keep 4.5:1 contrast against the card or page behind the stamp; check the rendered pair and switch to `var(--foreground)` if `var(--primary)` fails. Where CSS masks are unsupported the ring is skipped and only the word shows; in forced-colors mode the ring follows the system text colour."
    when: A brief or aesthetic asks for a rubber stamp, approval seal or round ink stamp.
  - id: word-comes-from-markup
    rule: The word is the element's own text, for example `<span data-effect="stamp-seal">Approved</span>`. Use one short word of about eight letters or fewer (the stylesheet uppercases and letterspaces it); a longer word does not fit inside the inner ring. The art holds no text, so the word stays real, selectable and translatable and a screen reader reads it as text.
    when: Choosing what the stamp says.
  - id: place-it-without-covering-text
    rule: "The stamp is a 7.5 rem inline-flex box that never exceeds its container's width and ignores pointer events. Place it yourself: `position: absolute` in a corner of a `position: relative` card with the card padding sized so no text sits under it, or in normal flow beside a heading. Check at 375 px that it neither covers body text nor causes horizontal scrolling."
    when: Positioning the stamp on a card, form or document page.
defining:
  - ship-the-stylesheet
  - word-comes-from-markup
  - place-it-without-covering-text
---

## About

Mark the element with data-effect="stamp-seal". Geometric ink only, no figurative or cultural imagery.
