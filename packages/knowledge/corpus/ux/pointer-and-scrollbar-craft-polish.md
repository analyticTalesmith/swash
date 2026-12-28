---
id: pointer-and-scrollbar-craft-polish
name: Pointer-Target and Scrollbar Craft
summary: Guidance for pointer targets and accessible custom scrollbars.
scope: pattern
appliesTo:
  - cursor
  - pointer
  - hover target
  - click target
  - desktop interaction
  - scrollbar
  - custom scrollbar
  - scrollbar-gutter
  - craft
  - accessibility
requirements:
  - id: pointer-target-sizing
    rule: A pointer/mouse-driven target does not need to meet the standard touch-target minimum (48x48dp) — precision is higher with a cursor than a finger, so a smaller hover-revealed control (e.g. an archive/delete icon that appears on row hover) is acceptable on desktop even where it would fail as a touch target on mobile. Conversely, don't let a button expand to full width or carry an intrinsic touch-sized hit area on a pointer-driven layout — oversized buttons read as mobile-first, not desktop-native. Interactivity itself should still be signaled by both a cursor-icon change AND a visual hover-state change together, not either alone.
    when: Any interactive element being sized/styled specifically for a mouse/trackpad-driven desktop layout, as distinct from a touch-driven mobile layout.
  - id: custom-scrollbar-accessibility
    rule: "A restyled scrollbar must preserve real usability, not just match the brand palette: minimum 3:1 contrast between thumb/track/page (matching WCAG's non-text-contrast bar), a hit area no smaller than roughly 24x24 CSS px (thinner than ~2-3px becomes hard to grab, especially for motor-impaired users), and it must never break native keyboard scrolling (Space for a screenful, arrow keys for incremental scroll). Avoid non-standard visual treatments (e.g. inset borders) that make the control unrecognizable as a scrollbar, and never hide a scrollbar entirely unless an alternative scroll affordance exists or the content is short enough that its full extent is already visible."
    when: Any custom-styled scrollbar (via `::-webkit-scrollbar` or the standard `scrollbar-color`/`scrollbar-width` properties).
defining:
  - pointer-target-sizing
  - custom-scrollbar-accessibility
---

