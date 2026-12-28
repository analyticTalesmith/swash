---
id: superellipse-squircle-geometry
name: Superellipse (Squircle) Corner Geometry
summary: Continuous-curvature corners, such as an app-icon squircle, differ from an ordinary circular border-radius.
scope: pattern
appliesTo:
  - squircle
  - superellipse
  - continuous corner
  - corner-shape
  - border-radius
  - clip-path
  - app icon shape
requirements:
  - id: native-corner-shape-with-fallback
    rule: "Use the native CSS Shapes Level 2 `corner-shape: squircle` property as the primary mechanism, paired with `border-radius` for the radius value it needs regardless — but ALSO provide a `clip-path: polygon(...)` fallback computed from the real superellipse parametric curve for engines without corner-shape support, expressed entirely in `calc(0%/100% ± Npx)` terms (not fixed pixel coordinates) so the polygon still scales correctly if the element's box size changes. Plain `border-radius` alone remains as a final fallback (clips to a circular arc rather than nothing) for any engine honoring neither of the above."
    when: Any card, button, modal, or icon-shaped surface where the aesthetic calls for a deliberately soft-but-structured corner treatment, not just 'rounded.'
  - id: superellipse-not-circular-arc
    rule: A circle and a true superellipse/squircle share only their radius endpoints — the curve BETWEEN those endpoints is visibly straighter-then-rounder for a real squircle (exponent n typically 4-5.5) versus a circular arc's constant curvature (n=2). If an aesthetic explicitly naming continuous-corner geometry as a defining trait, a plain border-radius is not a substitute and the distinction, while subtle at small sizes, is real and worth the extra CSS.
    when: An aesthetic's own narrative or doDont explicitly names superellipse/squircle/continuous-corner geometry as a defining trait (not just 'rounded corners' generically).
defining:
  - native-corner-shape-with-fallback
  - superellipse-not-circular-arc
---

## About

Worth reaching for whenever an aesthetic wants corners that read as deliberately soft-but-precise rather than generically rounded.
