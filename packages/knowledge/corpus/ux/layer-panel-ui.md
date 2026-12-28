---
id: layer-panel-ui
name: Layer Panel (Photoshop/Figma-Style Stacked Layers)
summary: "A stacked-layers editing panel (Photoshop/Figma-style) paired with a canvas: per-row visibility/lock toggles, drag-to-reorder-as-paint-order, drag-to-nest groups, and bidirectional canvas-selection sync."
scope: component
appliesTo:
  - layers
  - layer panel
  - layers panel
  - z-order
  - stacking order
  - paint order
  - canvas editor
  - figma
  - photoshop
  - visibility toggle
  - lock layer
  - group
  - nest
  - blend mode
  - opacity
requirements:
  - id: bidirectional-selection-sync-hover-preview
    rule: Selecting an item in the layer list must highlight the corresponding object on canvas, and selecting an object on canvas must highlight the corresponding row in the list — the sync is bidirectional, not one-directional. Additionally, hovering a row (without clicking) should preview-highlight that object's canvas location, since this lets a user locate an object without committing a selection action; make this hover-preview a togglable preference, not forced behaviour.
    when: Any layers panel paired with a canvas/artboard surface.
  - id: list-order-is-paint-order
    rule: The vertical position of a row in the layer list IS the stacking/paint order on canvas — the topmost row renders frontmost. Dragging a row up or down between other rows changes render order directly; do not add a separate numeric z-index control that must be reconciled against list position.
    when: Any layers panel that controls render order of canvas objects.
  - id: drag-into-vs-between-reparents-or-reorders
    rule: 'The same drag gesture must serve two distinct operations, disambiguated only by drop target: dropping a dragged row between two sibling rows reorders it at that hierarchy level, while dropping it onto (into) a group/frame row nests it inside that container. Do not require a separate "add to group" command for the common case.'
    when: Any layers panel that supports grouping/nesting in addition to flat reordering.
  - id: hover-revealed-lock-visibility-batch-toggle
    rule: The eye (visibility) and padlock (lock) icons should not be permanently rendered on every row at rest — reveal them on hover to keep the row visually quiet. Both icons must support a drag-across-multiple-rows gesture that batch-toggles several layers' lock or visibility state in one action, since toggling many rows one-by-one is a real, named pain point.
    when: Any layers panel row exposing per-layer visibility and lock controls.
defining:
  - bidirectional-selection-sync-hover-preview
  - list-order-is-paint-order
  - drag-into-vs-between-reparents-or-reorders
  - hover-revealed-lock-visibility-batch-toggle
fitsPages:
  - app
avoidPages:
  - landing
  - marketing
---

