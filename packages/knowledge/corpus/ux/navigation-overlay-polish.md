---
id: navigation-overlay-polish
name: Navigation & Overlay Polish
summary: "Conventions for modals, dialogs, tooltips, dropdowns, menus, tabs, breadcrumbs, and command palettes."
scope: pattern
appliesTo:
  - modal
  - dialog
  - focus trap
  - return focus
  - tooltip
  - popover
  - hover delay
  - dropdown
  - menu
  - escape key
  - command palette
  - fuzzy search
  - match highlight
  - tabs
  - tab indicator
  - breadcrumb
  - truncation
  - navigation
  - overlay
  - polish
  - context menu
  - right click
  - right-click
  - shift+f10
  - context menu key
  - collision detection
  - viewport edge
  - flip
  - outside click
  - click outside
  - dismiss on scroll
  - morph
  - expand from trigger
  - shared highlight
  - segmented control
requirements:
  - id: modal-initial-focus-placement
    rule: On open, focus moves inside the dialog — default to the first focusable element, unless the dialog's own content needs to be read in order first (multiple paragraphs, a list, a table) or is long enough that focusing the first control would scroll the dialog's own heading out of view. In either exception, put focus on the dialog's heading or opening paragraph, made focusable with tabindex="-1", rather than on a control.
    when: Any modal/dialog on open.
  - id: modal-focus-trap-return-focus
    rule: A modal dialog traps Tab/Shift+Tab so focus never leaves it while open. On close, focus must return to the exact element that opened the dialog, not the document body or a default position — a keyboard user who opened the modal from a specific button loses their place on the page if focus lands anywhere else.
    when: Any modal/dialog, both while open and specifically on its close.
  - id: modal-backdrop-dialog-coordination
    rule: "Define independent enter and exit animations for the backdrop and dialog so their timing remains coordinated. On close, keep the dialog in the DOM until the backdrop fade-out completes to avoid flicker."
    when: Any modal/dialog with an entrance or exit animation.
  - id: tooltip-vs-popover-interactivity
    rule: "A tooltip is a non-interactive, text-only overlay that never receives focus and closes the moment its trigger loses hover/focus — it exists only to label or supplement an element. If the overlay needs to contain a button, link, or any focusable control, it is not a tooltip: build it as a popover (or non-modal dialog) instead, which supports click-triggering and interactive content. Treating a tooltip as a place to put actionable content is the most common misuse of this pattern."
    when: Any hover- or focus-triggered overlay — decide tooltip vs. popover before implementing, not after content is already interactive.
  - id: tooltip-hover-delay-warm-cool
    rule: "A tooltip should not appear the instant the pointer passes over its trigger — the common convention is roughly a 300ms hover delay before the first tooltip in a session shows, to avoid firing on incidental mouse movement. A real refinement worth using: once a tooltip has shown and closes, start a short \"warm\" window (roughly 200-300ms) — if the user hovers a different tooltip trigger within that window, show it instantly with no delay, since they're clearly already in \"exploring tooltips\" mode. Once the warm window expires, the next tooltip goes back to the full delay."
    when: Any hover-triggered tooltip.
  - id: menu-escape-returns-focus-to-trigger
    rule: Pressing Escape while a dropdown/menu (or any item inside it) has focus closes the menu and returns focus to the button or menu item that opened it. This is not automatic browser/framework behaviour — it must be explicitly wired, and skipping it is a common, easy-to-miss gap.
    when: Any dropdown menu or menu button, on Escape.
  - id: dropdown-scale-from-trigger-origin
    rule: A dropdown/menu's open animation should scale or grow from the point on the trigger element it visually anchors to (set via CSS transform-origin, computed from which side/edge of the trigger the menu actually opened against), not from its own geometric centre. Scaling from the wrong origin makes the menu feel like it teleported in rather than growing out of the control that opened it.
    when: Any dropdown/menu with a scale- or grow-based open animation.
  - id: command-palette-match-highlighting
    rule: A command palette / fuzzy-search result list should visually highlight (typically bold) the specific characters within each result that matched the query, not just show the result. This lets a user see WHY a given result matched a query that doesn't look like an exact substring, which matters specifically because fuzzy matching (unlike plain substring search) can surface results whose relevance isn't otherwise obvious at a glance.
    when: Any fuzzy-matched search/filter result list, most commonly a command palette (Cmd+K style).
  - id: tabs-sliding-indicator
    rule: "Animate a tab bar's active indicator, such as an underline or pill, as it moves from the previous tab to the newly active tab. A shared element that repositions can achieve this. Animate content position or visibility changes; same-position value swaps need not animate."
    when: Any tab bar with more than one tab and a visible active-tab indicator, and in the same way any segmented control, list or menu that marks one chosen or hovered item with a single shared highlight.
  - id: breadcrumb-middle-collapse
    rule: When a breadcrumb path is too long or too deep to fit its container, truncate the middle segments first (never the root or the current/final page, which are the two ends users actually orient by) — collapse them behind a single ellipsis control. Clicking or focusing the ellipsis reveals the hidden segments (as a dropdown or expanded list), so the full path stays reachable, not just hidden.
    when: Any breadcrumb trail that can exceed its available width, or exceed a small fixed number of visible segments (roughly 4-5) regardless of width.
  - id: context-menu-viewport-collision
    rule: "When a context menu would overflow the viewport's bottom or right edge at its default anchor position, flip or shift it so the entire menu remains visible without clipping or forcing a scrollbar."
    when: Any context menu, on open, when its default position at the trigger anchor would overflow the viewport's bottom or right edge.
  - id: context-menu-keyboard-trigger-and-navigation
    rule: "Make a context menu reachable without a pointer: Shift+F10 or the Context Menu key opens it near the focused element. ArrowDown and ArrowUp move focus among items; Escape closes the menu and returns focus to the element that triggered it."
    when: Any context menu — both the keyboard-only open path and, once open, arrow-key/Escape handling within it.
  - id: context-menu-outside-dismissal
    rule: "Close an open context menu when the user clicks or taps outside it or scrolls the underlying page or container, so it does not remain at a stale position."
    when: Any open context menu, on an outside pointer interaction or a scroll of the page/container it is anchored over.
  - id: panel-grows-from-trigger
    rule: "Anything that opens, such as a menu, panel, sheet, popover or an input row, grows out of the control that opened it and returns into it on close, so the person sees where it came from and where to close it. A change of state in place, such as idle to loading to success, still cross-fades."
    when: "Any control that opens a menu, panel, sheet, popover or expanded input. A list card may also grow into its detail view and shrink back to its place when the item stays recognisable in the detail; this is a good option, not a requirement, and plain page navigation stays fine."
defining:
  - modal-initial-focus-placement
  - modal-focus-trap-return-focus
  - modal-backdrop-dialog-coordination
  - tooltip-vs-popover-interactivity
  - tooltip-hover-delay-warm-cool
  - menu-escape-returns-focus-to-trigger
  - dropdown-scale-from-trigger-origin
  - command-palette-match-highlighting
  - tabs-sliding-indicator
  - breadcrumb-middle-collapse
  - context-menu-viewport-collision
  - context-menu-keyboard-trigger-and-navigation
  - context-menu-outside-dismissal
---

