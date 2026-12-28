---
id: tree-view
name: Tree View
summary: Hierarchical, expandable/collapsible list with nested selection.
scope: component
appliesTo:
  - tree
  - hierarchy
  - nested
  - folder
  - expand
  - collapse
  - file explorer
  - outline
requirements:
  - id: single-tab-stop
    rule: The whole tree is exactly one Tab stop. Arrow keys move focus between nodes inside it.
    when: Any tree with more than one node.
  - id: roving-tabindex
    rule: Implement internal navigation with roving tabindex (one node has tabindex=0 at a time, the rest -1), not a real browser Tab order between nodes.
    when: Any tree with more than one node.
  - id: arrow-key-descent
    rule: Right arrow opens a closed node with children and, if already open, moves focus to its first child. Left arrow closes an open node, or if already closed, moves focus to its parent.
    when: Any node that has children.
  - id: indeterminate-tristate
    rule: A parent checkbox with some-but-not-all children selected must render a visually distinct indeterminate state, and that state must be announced to assistive tech explicitly — do not rely on `aria-checked="mixed"` alone without verifying it is actually announced by the target screen readers, since this is a real, still-open a11y pain point in production libraries, not a solved default.
    when: A parent node whose children have mixed selection state.
  - id: type-ahead
    rule: Typing a character while the tree has focus jumps focus to the next node whose label starts with that character.
    when: Any tree with more than a handful of sibling nodes at one level.
defining:
  - roving-tabindex
  - indeterminate-tristate
  - arrow-key-descent
  - single-tab-stop
fitsPages:
  - dashboard
  - app
avoidPages:
  - landing
  - marketing
---

## About

Use a tree view for hierarchical navigation.
