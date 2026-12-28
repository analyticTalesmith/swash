---
id: dither
name: "Dither"
summary: "Shades between tones with a pixel pattern, the look of early screens and limited palettes."
family: printing-and-reproduction
briefWords: ["pixel shading","limited-color image","patterned quantization"]
---

## Design opportunities

A small palette and visible pixel placement suggest intermediate tones. Edges remain aligned to the output grid.

- **Whole design.** Use the limited image palette across the artwork family. Echo one deliberate pixel pattern on a section marker while keeping navigation crisp.
- **Section.** Give one illustrative panel a limited palette and carry one of its tones into a clear caption band.
- **Component.** Use a dithered texture inside a thumbnail or decorative swatch.

## Strength and proof

Light keeps fine pixel steps between several values. Strong reduces the palette and makes the pattern visible.

Generate or author the asset at a known pixel density. Test the browser and final-export resampling. Check whether the darkest and lightest regions collapse, and keep data colour mappings intact. Keep text off the dither pattern.
