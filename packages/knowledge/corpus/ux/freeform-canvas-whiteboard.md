---
id: freeform-canvas-whiteboard
name: Freeform Infinite-Canvas Whiteboard
summary: Free-pan/zoom infinite canvas with freehand pen and shape tools and no typed-connection concept.
scope: component
appliesTo:
  - whiteboard
  - infinite canvas
  - freeform canvas
  - excalidraw
  - tldraw
  - freehand drawing
  - sketch
  - hand-drawn
  - sticky notes
  - diagramming
  - pan and zoom canvas
  - snapping
  - multiplayer undo
  - collaborative canvas
requirements:
  - id: multi-type-snapping-zoom-scaled-threshold
    rule: "Implement three snap types during move/resize on the canvas: bounds snapping (aligning edges, centres, and corners of the transformed shape against other shapes' bounding boxes), handle snapping (connecting a shape's own handle, e.g. an arrow endpoint, to another shape's outline or key points), and gap snapping (matching or centring the empty space between shapes). Define the snap threshold in screen pixels, not canvas units, so it feels the same at any zoom level, and exclude the shape currently being dragged plus any shape outside the current viewport from the snap-candidate set."
    when: Any freeform canvas offering shape move/resize/draw transforms.
  - id: viewport-culling-spatial-index-performance
    rule: Exclude off-screen shapes from the render pass as scene size grows (e.g. via display:none rather than removing them from the underlying document store, so they remain selectable/updatable once back in view), and back "what's currently on-screen" with a spatial index (e.g. an R-tree) that updates incrementally on change rather than being rechecked in full on every mutation — a full rescan per change is the specific failure mode that degrades brush-select, scribble-select, and erase operations as shape count grows into the thousands. Scale rendering fidelity down at low zoom / high on-screen shape count (level-of-detail) in addition to visibility culling.
    when: Any freeform canvas expected to hold hundreds to thousands of shapes.
  - id: multiplayer-undo-scoped-to-local-user
    rule: In a multiplayer session, scope undo/redo to each user's own local stack of self-originated changes — a user's undo must reverse only their own prior action, never a collaborator's change, and must not silently discard or corrupt a concurrent remote edit to the same element in the process.
    when: Any freeform canvas that supports real-time multi-user collaboration.
  - id: pressure-simulated-spline-smoothed-freehand-strokes
    rule: "Render a freehand stroke from a pressure/velocity-simulated, spline-smoothed outline, not a raw polyline through the pointer's sampled coordinates: first convert the raw input points into spline points, then generate a variable-width outline polygon around them, driving width from real stylus pressure where available and simulating it from inter-point velocity otherwise."
    when: Any freeform canvas offering a hand-drawn pen/marker tool.
defining:
  - multi-type-snapping-zoom-scaled-threshold
  - viewport-culling-spatial-index-performance
  - multiplayer-undo-scoped-to-local-user
  - pressure-simulated-spline-smoothed-freehand-strokes
fitsPages:
  - app
avoidPages:
  - landing
  - marketing
---

## About

This canvas supports freehand drawing without typed connections or a stacked-layers panel.
