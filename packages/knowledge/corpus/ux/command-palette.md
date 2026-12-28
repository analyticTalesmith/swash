---
id: command-palette
name: Command Palette
summary: Cmd+K/Ctrl+K keyboard-first action/search overlay — the kbar/cmdk/Raycast/Linear/Vercel family.
scope: component
appliesTo:
  - command palette
  - cmd k
  - ctrl k
  - quick switcher
  - action search
  - fuzzy search
  - kbar
  - cmdk
  - spotlight search
  - combobox
  - keyboard shortcuts
  - recent commands
  - nested actions
requirements:
  - id: command-palette-combobox-mechanics
    rule: "A command palette is an ARIA combobox-with-listbox, not a generic dropdown: the text input keeps DOM focus at all times, aria-activedescendant on the input points at the currently highlighted result row, and arrow keys move that pointer without moving actual focus off the input."
    when: Any command palette / Cmd+K-style overlay, on open and while navigating results.
  - id: command-palette-recent-first-grouping
    rule: Separate results into labelled buckets (commands / pages / recent items) rather than one flat list, and when the query is empty or short, promote recently used commands ahead of long-tail alphabetical or relevance matches — repeat use and speed matter more than exhaustive discovery in this pattern.
    when: Any command palette, both in its empty/just-opened state and while filtering.
  - id: command-palette-shortcut-hint-display
    rule: Each result row should show its label, optional secondary hint text, and — if the action has one — its keyboard shortcut, conventionally right-aligned on the row.
    when: Any command palette result row for an action that has an assigned keyboard shortcut.
  - id: command-palette-empty-state
    rule: Provide an explicit "no results" state that tells the user what to do next (adjust the query, browse a category) when a query matches nothing — a blank list after a failed query reads as broken, not as "nothing matched."
    when: Any command palette whose current query matches zero results.
  - id: command-palette-nested-backspace-navigation
    rule: Commands may open a sub-list of child actions (e.g. "Set status" -> its individual statuses). Backspace on an empty query navigates back up to the parent level rather than closing the palette, giving hierarchical commands a discoverable way back out.
    when: Any command palette that supports nested/hierarchical actions, when the query is empty and Backspace is pressed.
defining:
  - command-palette-combobox-mechanics
  - command-palette-recent-first-grouping
  - command-palette-shortcut-hint-display
  - command-palette-empty-state
  - command-palette-nested-backspace-navigation
fitsPages:
  - dashboard
  - app
avoidPages:
  - landing
  - marketing
---

## About

A command palette is a combobox-driven fuzzy search-and-execute surface. Apply the navigation overlay guidance for dropdown and menu mechanics, including opening, closing, returning focus on Escape, scaling from the origin, and highlighting matching characters.
