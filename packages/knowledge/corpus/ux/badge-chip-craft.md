---
id: badge-chip-craft
name: Badge, Chip, and Pill Craft
summary: The semantic and accessibility distinction between badges (static status indicators), chips (interactive, removable/selectable values), and pills (either, styled as a rounded label).
scope: pattern
appliesTo:
  - badge
  - chip
  - pill
  - tag
  - status indicator
  - filter chip
  - truncation
  - overflow
  - aria-pressed
  - live region
requirements:
  - id: badge-vs-chip-semantics
    rule: Choose static (non-interactive) markup for a badge that only communicates state (e.g. a status label like "Pending") and interactive markup (a real `<button>`, not a styled `<div>` with an onclick handler) for a chip that represents a selectable value or triggers an action (e.g. a removable filter tag). Do not make every pill clickable by default, and do not encode status via colour alone (WCAG 1.4.1 (Use of Colour)); a status badge needs text or an icon alongside its colour.
    when: Any small rounded label element — deciding whether it's a badge or a chip before choosing its markup.
  - id: interactive-chip-native-control
    rule: An interactive chip needs a native interactive role (a real `<button>`), an accessible name, a keyboard-operable trigger, and visible focus — and when it represents a toggleable selection state (e.g. a filter chip that's currently active), expose that state via `aria-pressed` matching the chip's visible selected appearance, not just a CSS class with no semantic equivalent.
    when: Any chip that responds to a click/tap and changes state (selected/removed/toggled).
  - id: chip-collection-overflow
    rule: "A collection of chips (e.g. active filter tags) must preserve every chip's label when space is constrained or text size increases — either wrap the collection onto additional lines, or provide an operable \"+N more\" disclosure control for hidden overflow items. Never clip the collection to a fixed height with `overflow: hidden`, which silently hides chips with no indication they exist."
    when: Any horizontal row of chips/tags with a variable, potentially large count.
  - id: compact-label-no-forced-wrap
    rule: "A single badge/chip/pill's own label text should stay on one line when the value is naturally bounded (a status word, a short tag) — use `white-space: nowrap` with a shrinkable container rather than letting the label itself wrap to a second line, which breaks the pill shape. For values that are genuinely unpredictable in length (a long user-entered tag), expose the full text to keyboard/pointer/touch users via a real disclosure mechanism, not a hover-only tooltip (hover-only excludes touch and keyboard users)."
    when: Authoring the CSS for a single badge/chip/pill element.
  - id: live-badge-announcement
    rule: When a badge's count updates asynchronously (e.g. a cart-item count, an unread-notification count), announce one meaningful, contextual status message ("3 items in cart") via a single `role="status"`/`aria-atomic="true"` region, rather than announcing a bare number with no context, or making every individual badge instance its own competing `aria-live` region (which produces overlapping, confusing announcements when multiple badges update near-simultaneously).
    when: Any badge whose displayed count/value changes without a full page reload.
defining:
  - badge-vs-chip-semantics
  - interactive-chip-native-control
  - chip-collection-overflow
  - compact-label-no-forced-wrap
  - live-badge-announcement
---
