---
id: node-canvas-editor
name: Node-Based Canvas Editor
summary: Free-pan/zoom canvas with typed node-to-node connections — the n8n/Zapier-zap-editor/Blender-Blueprint/React-Flow family.
scope: component
appliesTo:
  - node canvas
  - node editor
  - node graph
  - workflow editor
  - flow editor
  - visual programming
  - pan and zoom canvas
  - typed connections
  - sockets and ports
  - n8n
  - zapier
  - blueprint
  - react flow
requirements:
  - id: keyboard-focus-navigation
    rule: "Make every node and edge individually keyboard-focusable: Tab moves focus onto the canvas and between elements, Enter/Space selects the focused node or edge, Escape clears selection, and arrow keys reposition a focused node. Auto-pan the canvas to keep the focused element in view as focus moves."
    when: Any node-based canvas editor, regardless of underlying graph library.
  - id: crossing-minimization-auto-layout
    rule: In any auto-arrange or auto-route feature, prioritize minimizing edge crossings over other layout aesthetics (symmetry, bend count, area) — edge-crossing count is the empirically dominant factor in graph comprehension, so it should win when layout goals conflict.
    when: Any node-based canvas editor that offers an auto-layout or auto-route feature.
  - id: type-coded-ports
    rule: Give each distinct data type its own consistent socket/port colour across the whole node system, so type-compatible connections are visually traceable without reading labels.
    when: Any node-based canvas editor where nodes expose typed input/output ports.
  - id: frame-and-minimap-navigation
    rule: Provide frame-selected and frame-all navigation shortcuts, and show a minimap once a graph exceeds a screen's worth of nodes.
    when: Any node-based canvas editor; the minimap specifically once a graph grows beyond what fits on one screen.
  - id: node-density-cognitive-tradeoff
    rule: Treat "few large multi-purpose nodes vs. many small single-purpose nodes" and "on-node vs. side-panel configuration" as a real notation-design tradeoff (closeness of mapping vs. diffuseness vs. hidden dependencies) to be decided deliberately, not just visual density or polish.
    when: Any node-based canvas editor's node-vocabulary and node-configuration design decisions.
defining:
  - keyboard-focus-navigation
  - crossing-minimization-auto-layout
  - type-coded-ports
  - frame-and-minimap-navigation
fitsPages:
  - app
avoidPages:
  - landing
  - marketing
---

