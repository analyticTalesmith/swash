---
id: file-manager
name: File Manager
summary: Grid/list browser for files and folders — breadcrumb navigation, multi-select, drag-and-drop move/copy.
scope: component
appliesTo:
  - file manager
  - file browser
  - library browser
  - breadcrumb
  - grid view
  - list view
  - multi-select
  - drag and drop
  - move
  - copy
  - duplicate file
requirements:
  - id: breadcrumb-overflow-collapse
    rule: When the full folder path exceeds the breadcrumb's available width, collapse it into a dropdown at the start of the breadcrumb holding the parent segments closest to the root — never truncate the path silently or let it overflow the container.
    when: A folder path deep enough that its full breadcrumb would exceed the available horizontal space.
  - id: multi-select-modifier-convention
    rule: Shift-click selects a contiguous range from the last-clicked item; Ctrl-click (Cmd-click on macOS) toggles an individual item in or out of the selection without clearing the rest.
    when: Any file/folder list or grid supporting multi-select.
  - id: drop-onto-folder-vs-between
    rule: Dropping a dragged file directly onto a folder row/tile moves that file INTO the folder. Dropping between rows or onto empty list space is a reorder/relocate-within-the-current-view action, never an implicit move-into-folder. The two must be visually distinguishable while dragging (a highlighted folder target vs. an insertion-line indicator).
    when: Any drag-and-drop interaction inside a file manager's list/grid view.
  - id: duplicate-name-conflict-prompt
    rule: A move or copy that would collide with an existing name in the destination must prompt explicitly with real choices (Replace, Keep Both — auto-suffixed, e.g. "file (2).txt" — or Skip), never silently overwrite and never silently auto-rename without telling the user.
    when: A move/copy operation whose destination already contains an item with the same name.
  - id: view-mode-persistence
    rule: The grid-vs-list view-mode toggle is a real user preference and must persist (per-folder or globally, either is defensible) rather than resetting to a default every session.
    when: Any file manager offering both grid and list view modes.
defining:
  - breadcrumb-overflow-collapse
  - multi-select-modifier-convention
  - drop-onto-folder-vs-between
  - duplicate-name-conflict-prompt
  - view-mode-persistence
fitsPages:
  - dashboard
  - app
avoidPages:
  - landing
  - marketing
---

## About

Combine the main list or grid pane and cross-pane interactions with a tree view in the sidebar.
