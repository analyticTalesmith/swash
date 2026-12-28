---
id: stepped-neutral-depth-hierarchy
name: Stepped Neutral-Tone Depth Hierarchy
summary: Communicate surface nesting depth via a stepped neutral-tone value ramp (background -> layer-01 -> layer-02 -> layer-03) rather than drop-shadow elevation.
scope: pattern
appliesTo:
  - elevation
  - depth
  - layering
  - surface hierarchy
  - color-mix
  - neutral tone
  - no shadow
  - flat depth
  - tonal elevation
requirements:
  - id: color-mix-depth-step
    rule: 'Express nesting depth as a registered @property integer (e.g. --layer-depth or --tw-elevation-level, syntax "<integer>" or "<number>", inherits: false) driving `background-color: color-mix(in oklch, var(--background), var(--foreground) calc(var(--layer-depth) * Nstep%))` — a small, even percentage step (5-8% per level is a starting point; adjust per palette) mixed toward the foreground/ink colour. Each level should be perceptibly, not just technically, different from its neighbor.'
    when: Any UI that needs to communicate nested/stacked surfaces (a card inside a page, a popover inside a card, a modal above everything) without relying on box-shadow to carry that meaning.
  - id: guarantee-visible-hierarchy
    rule: "If more than one surface using this technique can legitimately co-occur in the same view (e.g. a card AND a nested panel AND a tile, all visible together), do not let each surface sample its own depth level independently and hope they differ — pin distinct, deterministic depth values per the specific slot/context combination that's expected to co-occur, so the hierarchy is guaranteed visible rather than probabilistically sometimes-invisible."
    when: Wiring this technique for more than one surface type that could appear together in the same composed view.
  - id: shadow-forced-off
    rule: "When adopting stepped-tone depth as the primary hierarchy signal, explicitly set `box-shadow: none` (don't just omit a shadow declaration and hope nothing upstream adds one) — this technique's whole value proposition is depth-without-shadow, and a stray inherited or composited shadow undermines the read and can visually fight the tone step."
    when: Applying this technique to any surface where another rule/composite in the same stacking context might already be contributing a shadow.
defining:
  - color-mix-depth-step
  - guarantee-visible-hierarchy
  - shadow-forced-off
---
