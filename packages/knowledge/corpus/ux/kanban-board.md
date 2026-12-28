---
id: kanban-board
name: Kanban Board
summary: Drag-and-drop cards moved between status columns.
scope: component
appliesTo:
  - kanban
  - board
  - columns
  - drag between columns
  - work in progress
  - wip limit
  - status board
requirements:
  - id: wip-limits
    rule: Support an optional, explicit work-in-progress (WIP) limit per column. Once a column is at its limit, no new card can enter it — even if a team member is free to work on it, which is the actual mechanism that surfaces a real bottleneck rather than letting it hide. Show a visible indicator when a column is at or over its limit, and show a live card count in each column header (most valuable once a WIP limit is set) so the count can be compared against the limit at a glance. This is the real, named practice that distinguishes a Kanban board from a plain to-do board, not an optional decoration.
    when: Any Kanban board where columns represent real workflow stages (not a generic freeform card sorter).
  - id: keyboard-drag-alternative-required
    rule: Any card-move-between-columns interaction implemented via dragging must also be achievable through a single-pointer, non-drag path — e.g. a "Move to..." menu or button on each card. WCAG 2.2's real Level AA success criterion for dragging movements explicitly names kanban-style reorder/move interactions as covered functionality, not a hypothetical edge case.
    when: Any Kanban board that supports moving cards via drag-and-drop.
  - id: dnd-kit-as-real-standard
    rule: "`@dnd-kit` is the real current implementation standard for this interaction specifically because it provides keyboard and screen-reader support by default, unlike the unmaintained `react-beautiful-dnd`. The real shape: a `DndContext` wrapping the board, a per-column `SortableContext`, and separate pointer/keyboard/touch sensors as genuinely distinct input modalities, not one generic handler."
    when: Choosing a drag-and-drop implementation library for a Kanban board.
defining:
  - wip-limits
  - keyboard-drag-alternative-required
  - dnd-kit-as-real-standard
fitsPages:
  - dashboard
  - app
avoidPages:
  - landing
  - marketing
---

## About

Apply the drag-and-drop guidance for handle visibility and feedback. Kanban columns are cross-container drop zones, so use explicit cues rather than movement-based feedback.
