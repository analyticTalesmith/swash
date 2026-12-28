---
id: interaction-polish
name: Interaction-Polish Microinteractions
summary: Small implementation details that separate a modern, professional-feeling product from a generic one — distinct from the a11y/state-craft rules already covered (empty states, error placement, skeleton timing).
scope: pattern
appliesTo:
  - polish
  - microinteraction
  - floating label
  - float label
  - inline edit
  - click to edit
  - autosave
  - save indicator
  - saving
  - copy to clipboard
  - character counter
  - input counter
  - sticky header
  - stuck header
  - craft
  - professional finish
  - trigger
  - feedback
  - slider
  - readout
  - live value
  - hover
  - reveal on hover
  - keyboard
requirements:
  - id: microinteraction-framework
    rule: "Design and evaluate any small interactive detail against a 4-part structure: Trigger (what starts it — user action or system event), Rules (the logic governing what happens), Feedback (how the system visibly/audibly confirms it happened), and Loops & Modes (does it repeat, escalate, or enter a special state over time). A microinteraction that's missing an explicit Feedback step is the most common failure mode — an action that silently succeeds reads as broken even when it worked."
    when: Any time a new small interactive detail is being authored, or an existing one is being judged for completeness.
  - id: floating-label-tradeoffs
    rule: "A floating/animated label (sits inside the field at rest like a placeholder, shrinks and moves above the input on focus or once filled, paired with a border/underline colour change) is real, named craft — but carries a documented accessibility cost: no room for a hint alongside the label, the shrunk text is often too small to read, the layout shift disorients low-vision/cognitively-impaired users, and a low-contrast floated label can make a filled field look untouched. Default to a static label above the field with a full-height border; reach for the floating variant only when density is a stated design priority, and if used, keep the floated label large enough and high-contrast enough to read at rest."
    when: Any text input, email input, or textarea being generated for a form.
  - id: inline-edit-on-click
    rule: A single-field value the user can rename in place (a document title, an item label) renders as plain text with a hover affordance (background highlight or a subtle edit icon) rather than an always-visible input. Clicking swaps it for a text input, auto-focused with existing content selected. Enter commits the value and reverts to static text; Escape cancels and restores the prior value. Because the edit affordance is invisible until hovered, it needs a clear enough cue that the interaction is discoverable without a tooltip.
    when: Any single-field value the user can rename directly in place, without opening a separate form or dialog.
  - id: autosave-status-indicator
    rule: When a field or document saves automatically (no explicit Save button, or a Save button that goes inert once state matches storage), show a small status indicator near the point of edit — never a global toast — cycling from a pending state ("Saving\u2026") to a confirmed state ("Saved" or "All changes saved"). If an explicit Save button already exists, its own label can perform this role directly (becoming "Saved" once current) instead of adding a separate status line.
    when: Any field or document with autosave behaviour, or any save action whose completion isn't otherwise visually obvious.
  - id: copy-confirmation-timing
    rule: A copy-to-clipboard control swaps its icon from the copy glyph to a checkmark on success, holds that state for roughly 1.5-2 seconds (longer than most sub-second microinteractions, since this confirmation specifically needs to be noticed and read, not just glimpsed), then reverts to the copy glyph.
    when: Any copy-to-clipboard button or icon.
  - id: character-counter-threshold
    rule: A character/input counter should not be visible from the first keystroke on every bounded field — show it only where a user could plausibly reach or exceed the limit. Render it low-visual-weight (muted) while well under the limit, increasing in visual weight and switching toward a warning/error colour as the count approaches or exceeds the limit.
    when: A text input or textarea with a stated maximum length that users commonly approach (e.g. a bio field) — not one whose bound is rarely reached in practice (e.g. a 200-character name field).
  - id: sticky-header-stuck-shadow
    rule: 'A sticky/pinned element (most commonly a table header) needs a visible cue that it has left normal document flow, since `position: sticky` alone gives no native visual signal. Escalate its box-shadow once the sticky state activates — from a subtle resting shadow to a stronger, larger one — detected via IntersectionObserver, since no native CSS "stuck" selector exists yet.'
    when: "Any element using position: sticky, most commonly a table header or a sidebar section header."
  - id: value-echoed-beside-control
    rule: "A control that sets a value shows the value, and what it means, right beside it as it changes: a slider that writes 'reaches 88% of your limit', a button that names the choice, the old size struck through beside the new one, width and height shown while resizing."
    when: "Any slider, stepper, picker, resize handle or other control whose value matters beyond its position. Where the control changes something visible, the result follows the drag itself, not the release."
  - id: hover-reveal-has-focus-and-tap-path
    rule: "Anything revealed on hover, such as a preview, a copy button, row actions or a menu panel, must also appear on keyboard focus and be reachable by tap, and its space is reserved so nothing shifts when it appears. Where a gesture is the main way, say the keyboard way beside the control."
    when: "Any content, action or state shown only when the pointer is over an element."
defining:
  - microinteraction-framework
  - floating-label-tradeoffs
  - inline-edit-on-click
  - autosave-status-indicator
  - copy-confirmation-timing
  - character-counter-threshold
  - sticky-header-stuck-shadow
---

## About

For each interaction, define what starts it, what happens, and how the system confirms it; account for repeated or escalated behaviour where relevant.
