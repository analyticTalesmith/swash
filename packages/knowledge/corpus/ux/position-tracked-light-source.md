---
id: position-tracked-light-source
name: Position-Tracked Light Source (Off-Axis / Cursor-Tracked)
summary: A light or glow effect with a movable origin defined by registered @property x/y custom properties.
scope: pattern
appliesTo:
  - spotlight
  - key light
  - cursor tracking
  - hover glow
  - reveal effect
  - off-axis
  - radial gradient
  - chiaroscuro
  - position custom property
requirements:
  - id: registered-position-property
    rule: "Register the light's origin as real @property custom properties (e.g. --key-x/--key-y or --spot-x/--spot-y, syntax \"<percentage>\" or \"<length>\", inherits: true or false depending on whether descendants should see it), with a RESTING-state initial value baked into the property registration itself — never leave the resting position undefined and only set by a hover/JS handler, since a static page with no pointer interaction still needs a correct default position; a custom-property default must be the resting state, never an animation's end state."
    when: Building any glow/spotlight/highlight effect that has or could have a real spatial origin, as opposed to a purely decorative full-surface wash.
  - id: off-center-by-default
    rule: Default the position off-center (e.g. ~25-30% from an edge, not 50%/50%) unless the intended effect calls for a centred source. A centred radial gradient is the generic, AI-default 'spotlight card' look; real photographic/theatrical/interaction-design light sources are almost never dead-center, and that asymmetry is usually the entire visual difference between 'generic glow' and 'intentional light.'
    when: Choosing default coordinates for any position-tracked light effect.
  - id: hard-vs-soft-falloff-intent
    rule: "Decide falloff steepness deliberately, don't default to a generic soft/wide gradient: a small-radius, hard-edged falloff (few gradient stops, tight percentage spread) reads as a real directional light source or a precise interaction cue; a large, soft, evenly-tapering gradient reads as ambient/theatrical. Match the choice to what the effect is meant to communicate — a cinematographic key light and a cursor-hover reveal both want the HARD end of this spectrum; an ambient mood wash wants the soft end."
    when: Authoring the gradient stop sequence for a position-tracked light effect.
defining:
  - registered-position-property
  - off-center-by-default
  - hard-vs-soft-falloff-intent
---

