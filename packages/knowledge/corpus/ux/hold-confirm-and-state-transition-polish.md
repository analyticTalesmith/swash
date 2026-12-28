---
id: hold-confirm-and-state-transition-polish
name: Hold-to-Confirm & Stateful-Component Transition Polish
summary: "Animation guidance for hold-to-confirm controls and transitions between component states."
scope: pattern
appliesTo:
  - hold to confirm
  - press and hold
  - long press
  - progress fill
  - destructive action
  - state transition
  - button state
  - loading state
  - success state
  - error state
  - morph
  - crossfade
  - accessibility
  - pointer gesture
  - anchor
  - reduced motion
  - motion sensitivity
  - count up
  - number animation
requirements:
  - id: hold-confirm-fill-mechanism
    rule: "Show a circular or linear fill growing continuously while pressed, with a secondary cue such as a scale-down or glow. Briefly move the fill on a tap to hint that holding is needed. Start a ring at 12 o'clock or a bar at its leading edge."
    when: "Any hold-to-confirm control for an irreversible action, where comfortable keyboard or typed input is unavailable, or where sustained input prevents accidental activation."
  - id: hold-confirm-severity-timing
    rule: "Scale hold duration to severity: roughly 1-1.5 seconds for an easily reversible action, up to 3 seconds for a terminal or irreversible single-item action, and up to 5 seconds for a critical action affecting other people or entities."
    when: Any hold-to-confirm control — set the duration deliberately per this scale, don't default to an arbitrary or copied number.
  - id: hold-confirm-early-release-retract
    rule: "If the user releases early, retract the fill to zero noticeably faster than it filled."
    when: Any hold-to-confirm control, on release before the fill reaches 100%.
  - id: hold-confirm-gesture-accessibility
    rule: "WCAG 2.5.1 Pointer Gestures treats long press and click and hold as simple single-pointer actions. People with tremor, limited dexterity, or fatigue may still be unable to sustain a press. When a keyboard or typed-input alternative is available, never make hold-to-confirm the only path to a destructive action."
    when: Any hold-to-confirm control being generated — check whether the surface also has a keyboard/typed-input path available; if so, don't make press-and-hold the sole route to the action.
  - id: state-transition-fade-not-morph
    rule: "Cross-fade transitions between component states such as idle, loading, success, and error rather than morphing the shape or swapping instantly. A value, label, or icon change at a fixed location uses a fade rather than positional or shape-changing motion. Use the project's quick duration token for the cross-fade; choose any automatic return to idle per product."
    when: Any component with a defined idle/loading/success/error (or similar) state machine transitioning between those states. Opening and closing a menu, panel or sheet is not a state change in place; it follows panel-grows-from-trigger.
  - id: motion-keeps-an-anchor
    rule: "In any transition, keep the frame, the controls and everything that did not change still, and move only what changed, so the person never has to find their place again."
    when: "Any animated change on screen: a state change, content swap, reorder or panel opening."
  - id: large-motion-has-a-still-version
    rule: "Large zoom, spin, parallax, camera moves and long scroll-linked scenes need a still version under reduced motion, and any text must be still before it has to be read. Flashing more than three times a second is never allowed."
    when: "Heroes, brand pieces, scroll scenes and any motion that moves most of the screen."
  - id: count-up-once-short-readable
    rule: "A number may count up once, on first view, in under about a second. Never animate a number people are reading or comparing, and show it at its final value under reduced motion."
    when: "Any animated number or counter."
defining:
  - hold-confirm-fill-mechanism
  - hold-confirm-severity-timing
  - hold-confirm-early-release-retract
  - hold-confirm-gesture-accessibility
  - state-transition-fade-not-morph
---

