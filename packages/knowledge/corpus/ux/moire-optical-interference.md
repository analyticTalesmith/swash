---
id: moire-optical-interference
name: Moiré / Optical Interference Texture
summary: "An optical vibration or beat effect made with two near-identical gradient layers at a slight offset."
scope: pattern
appliesTo:
  - moire
  - optical illusion
  - op art
  - vibrating pattern
  - interference
  - kinetic texture
  - bridget riley
requirements:
  - id: two-layer-slight-offset
    rule: Stack two structurally-identical `repeating-linear-gradient()` (or repeating-radial/conic-gradient) layers as separate background-image entries, with a small angular or period offset between them (roughly 1-3° of angle, or a few percent of period) — a SINGLE gradient layer, no matter how fine its lines, cannot produce a moiré beat; the effect is emergent from two overlapping near-identical frequencies, not a property of one pattern.
    when: Any texture that's meant to read as optically active/vibrating (Op Art, Bridget Riley/Victor Vasarely-style work, or any aesthetic wanting a 'the pattern seems to move when you look at it' quality) rather than a flat static repeat.
  - id: offset-must-be-small-and-real
    rule: The offset between the two layers must be small enough that the layers are still clearly 'the same pattern, slightly misaligned' — too large an offset just produces two visible independent patterns with no interference; too small (or zero) produces no beat at all, just a slightly-thicker single pattern. There's a real working range, not an arbitrary choice — start near 2° of angular offset or ~2% of period offset and adjust from there rather than guessing a large round number.
    when: Choosing the specific offset value when implementing this technique.
defining:
  - two-layer-slight-offset
  - offset-must-be-small-and-real
---

## About

Worth reaching for whenever an aesthetic wants a texture that reads as kinetic/vibrating/alive rather than a flat print, not just for literal Op Art work.
