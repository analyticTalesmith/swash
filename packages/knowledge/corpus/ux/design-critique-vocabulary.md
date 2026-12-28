---
id: design-critique-vocabulary
name: Design Critique Vocabulary
summary: Principles for judging contrast, repetition, alignment, proximity, usefulness, clarity, honesty, and detail in a design.
scope: pattern
appliesTo:
  - critique
  - design taste
  - CRAP
  - contrast
  - repetition
  - alignment
  - proximity
  - good design
  - principles
  - aesthetic judgment
requirements:
  - id: crap-contrast
    rule: Elements that differ in role or importance (a primary vs. secondary button, a heading vs. body text) must differ visibly enough to read as different at a glance — size, weight, or colour, not a marginal shade difference. If two elements are almost-but-not-quite distinguishable, make them clearly the same treatment or clearly a different one; a near-miss reads as an error, not a subtle choice.
    when: Any pair of sibling elements with different semantic roles rendered near each other.
  - id: crap-repetition
    rule: A visual choice (a colour, a corner radius, a spacing unit, a type treatment) that appears once should reappear consistently everywhere the same role recurs — repetition is what makes a set of screens read as one coherent system rather than a series of independent decisions.
    when: Any repeated component or role across multiple screens/views in the same generated system.
  - id: crap-alignment
    rule: Every element should share a visual edge or axis with at least one other element on the screen — nothing should be placed at an arbitrary, unaligned position. An element with no shared alignment line reads as accidental, not intentional.
    when: Any element placement decision during layout generation.
  - id: crap-proximity
    rule: Related items need less whitespace between them than unrelated items — proximity itself communicates grouping. If two elements need an explicit label or divider to clarify that they're related, they are probably not close enough together for the layout to communicate it on its own.
    when: Any set of related fields, controls, or content blocks being laid out together.
  - id: rams-useful
    rule: Every visual element in a generated screen should serve the task at hand; a purely decorative element with no functional or informational role is a candidate for removal, not a default to reach for.
    when: Reviewing a generated screen for elements that don't serve the stated task.
  - id: rams-understandable
    rule: A control's function should be identifiable from its appearance alone, without requiring a tooltip to explain it. Icon-only buttons with no visible label should be reserved for near-universally recognized icons (search, close, menu) — a novel or ambiguous action needs a visible text label, not just an icon plus an aria-label satisfying accessibility alone while leaving sighted users guessing.
    when: Any icon-only interactive control.
  - id: rams-honest
    rule: A generated UI must not visually imply a capability, state, or outcome the underlying system doesn't actually have — a fake/simulated progress indicator that isn't tied to real progress, a disabled-looking control that's actually clickable, or a success state shown before an action has actually completed are all violations of this principle, not neutral stylistic choices.
    when: Any element whose visual state communicates information about system state.
  - id: rams-thorough
    rule: Craft quality is judged at the level of small, easy-to-skip details (focus rings, empty states, loading transitions, hover timing) as much as the overall layout.
    when: Any generation pass that treats "the layout is right" as sufficient without checking small details.
  - id: rams-as-little-as-possible
    rule: "When in doubt about whether to add a visual embellishment or omit it, the default should be omission — \"less, but better.\" Decoration-forward aesthetics (steampunk, maximalism, afrofuturism) are a legitimate, deliberate choice when the brief calls for them. Decoration must serve the chosen aesthetic, and this principle applies to restrained/minimal directions specifically."
    when: A restrained/minimal-direction generation, deciding whether to add an additional visual flourish.
defining:
  - crap-contrast
  - crap-repetition
  - crap-alignment
  - crap-proximity
  - rams-useful
  - rams-understandable
  - rams-honest
  - rams-thorough
  - rams-as-little-as-possible
---
