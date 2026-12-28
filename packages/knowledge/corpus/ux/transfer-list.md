---
id: transfer-list
name: Transfer List
summary: Paired side-by-side lists with a move mechanism between them (e.g.
scope: component
appliesTo:
  - transfer list
  - dual list
  - shuttle
  - picklist
  - move between lists
  - assign
  - role assignment
requirements:
  - id: paired-list-move-mechanism
    rule: Provide two lists side by side with an explicit move mechanism between them — either dedicated move-left/move-right buttons acting on the current selection, or a select-all/select-none control per side paired with a live selected/total counter. Both are real, documented composition patterns; pick one deliberately rather than blending both into one confusing interface.
    when: Any dual-list selection interface for moving items between two pools.
  - id: desktop-only-limitation-flagged
    rule: Treat mobile/touch transfer-list UX as a real open design problem, not a silent reuse of the desktop dual-column layout — MUI's own docs explicitly flag this component as desktop-only with mobile support still an open issue. On narrow viewports, consider a single-list-with-toggle or a different pattern entirely rather than shrinking two columns to fit.
    when: Any transfer list rendered at a viewport width where two side-by-side lists would be impractical.
  - id: keyboard-model-underspecified
    rule: "No dedicated WAI-ARIA pattern exists for Transfer List. Compose the keyboard model from adjacent documented patterns by analogy: arrow keys move focus/selection within each side's list (Listbox pattern), Tab moves between the two lists and the move controls, Enter/Space on a move control transfers the current selection. State this explicitly as an analogy-derived composition, never as if a dedicated spec exists."
    when: Any transfer list implementation, since no library ships a documented keyboard model to copy.
  - id: selection-clears-on-transfer
    rule: When an item moves from one side to the other, its selection state clears — it lands unselected in the destination list. Carrying selection across the move risks an accidental repeat transfer if the user reuses the same shortcut or double-clicks.
    when: Any successful item transfer between the two lists.
defining:
  - paired-list-move-mechanism
  - keyboard-model-underspecified
  - desktop-only-limitation-flagged
  - selection-clears-on-transfer
fitsPages:
  - dashboard
  - app
avoidPages:
  - landing
  - marketing
---

## About

"available roles" -> "assigned roles"). Ensure the transfer controls work on desktop and support accessible operation.
