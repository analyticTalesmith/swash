---
id: effects-by-name
name: Visual Effects You Can Build From the Name
summary: Twenty-one visual effects that came out recognisable from the name alone, with no recipe needed, plus the defects that recurred in them.
scope: pattern
appliesTo:
  - effects by name
  - visual effect
  - glass backdrop
  - brushed metal
  - neumorphic
  - paper grain
  - halftone
  - riso grain
  - deco frame
  - border trace
  - scallop divider
  - ornament rule
  - neon glow
  - blind light
  - aurora glow
  - crt cursor
  - stagger entrance
  - outline text
  - editorial type
  - chrome text
  - vapor sun grid
  - deco sunburst
  - mountain fog
  - frosted glass
  - scanlines
  - sunburst
  - grain
  - glow
requirements:
  - id: build-from-the-name
    rule: "Build these effects in plain CSS (gradients, filters, masks, inline SVG data URIs, `backdrop-filter`, `@keyframes`) with colours from the kit's tokens: glass backdrop, brushed metal, neumorphic, paper grain, halftone, riso grain, deco frame, border trace, scallop divider, ornament rule, neon glow, blind light, aurora glow, crt cursor, stagger entrance, outline text, editorial type, chrome text, vapor sun grid, deco sunburst, mountain fog. Follow the specific guidance for text shimmer, stamp seal, and torn edge."
    when: A brief or aesthetic asks for one of the named effects.
  - id: colour-from-the-intended-token
    rule: "Pick the token for the effect's intended hue, not the nearest default: gold rings or frames use the accent or primary token, not a grey or muted one; ink and glow colours use `var(--primary)`, `var(--accent)` or `color-mix()` of them. Never write raw colours, and do not introduce a hue the kit does not have. Check the rendered hue against the kit's palette before finishing."
    when: Colouring any effect, especially rings, frames, traces, sunbursts and glows.
  - id: highlights-readable
    rule: "A highlight, bevel, glow or light band must be visible against the surface it sits on: raise its contrast until it reads at a glance, and test it on the real background, not a mid-grey. Neumorphic shadows need both a lighter and a darker side with clearly different values; a blind-light stripe or aurora needs distinct bands or blobs, not one diffuse wash. Do not lighten text that is already pale; if a glint would be pale on pale, use the surface's contrast token instead."
    when: Authoring neumorphic, blind light, aurora glow, neon glow, chrome text or any light-on-surface effect.
  - id: art-anchored-and-unclipped
    rule: "Decorative art (a vapor sun, sunburst, frame, scanline overlay) must be anchored to the element it decorates: position it with `inset` or explicit edges on a `position: relative` parent, size it from the parent, and make sure it is not clipped by `overflow: hidden` or left floating beside a gap. Check the horizon, centre or origin sits where the design puts it, and the art stays behind the text (`z-index`, `pointer-events: none`)."
    when: Authoring vapor sun grid, deco sunburst, deco frame, mountain fog or a CRT overlay.
  - id: narrow-width-keeps-the-effect
    rule: Render the effect at 375 px as well as 1280 px. It must stay visible and in place (a sunburst not mostly off-screen, a scanline overlay covering the whole card, not stopping part-way down the page) and must not cause horizontal scrolling. Size art with relative units or `min()` and `clamp()`, not fixed pixel widths larger than the viewport.
    when: Before calling any background, overlay or scene effect done.
  - id: no-forced-wrap-on-controls
    rule: "An effect applied to a button or control (glow, border trace, neumorphic, stagger entrance) must not change its label layout: keep `white-space: nowrap` on short labels and add padding for any ring, trace or shadow rather than shrinking the content box. Animated effects write `@keyframes` with a unique name and a `prefers-reduced-motion: reduce` guard that leaves a static resting state."
    when: Applying an effect to buttons, links or inputs, or animating anything.
defining:
  - build-from-the-name
  - colour-from-the-intended-token
  - highlights-readable
  - art-anchored-and-unclipped
  - narrow-width-keeps-the-effect
  - no-forced-wrap-on-controls
---

## About

Build these from the name in plain CSS using the kit's tokens, then run the checklist. Recognisable is not polished: no effect in the test scored above 2 of 3, so the checklist is what separates a first pass from a finished one.
