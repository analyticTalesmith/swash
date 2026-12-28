---
id: data-display-polish
name: Data-Display Polish (Tables, Lists, Pagination)
summary: Small implementation details specific to displaying tabular/list data — sorting, pagination vs.
scope: pattern
appliesTo:
  - column resize
  - resize handle
  - resize cursor
  - col-resize
  - column width
  - autofit column
  - window splitter
  - table
  - data table
  - sort
  - sortable
  - pagination
  - infinite scroll
  - load more
  - row hover
  - row selection
  - checkbox column
  - select all
  - empty state
  - no results
  - zero results
  - frozen column
  - sticky column
  - pinned column
  - striped rows
  - zebra stripes
requirements:
  - id: sort-cycle-and-indicator
    rule: "A sortable column header shows a caret/arrow icon reflecting its current state: pointing up for ascending, down for descending. Clicking cycles the column through ascending, descending, and back to unsorted (default 3-state cycle) — not a 2-state ascending/descending-only toggle, unless the data has a meaningful default order to return to. The active sort column's icon renders in an active/filled style distinct from any unsorted columns' icons. Use the `aria-sort` attribute (`ascending` | `descending` | `none`) on the header cell so the current state is announced to assistive tech, not just shown visually."
    when: Any table column that supports sorting.
  - id: pagination-vs-infinite-scroll
    rule: 'Use pagination (or a "Load more" button) instead of infinite scroll whenever users need to find a specific item, compare items across the list, reliably return to a previously-seen position, or share/bookmark a link to a specific place in the results — infinite scroll causes real, documented backtracking and comparison problems for these goal-driven tasks. Infinite scroll is appropriate only for homogeneous, discovery-oriented browsing with no specific target (a feed, a discovery grid) where minimizing interaction cost matters more than addressability. A "Load more" button is a real middle ground: it avoids DOM bloat and gives users more control than automatic infinite scroll while still lowering the friction of numbered pagination.'
    when: Any paginated/large data table, admin list view, or content feed where you must choose between pagination, infinite scroll, and a "Load more" button.
  - id: row-hover-always-on
    rule: A data table row's hover state should always be enabled, even when the row itself isn't clickable/interactive — the highlight helps a user visually track which row they're scanning across many columns. This is distinct from whether the row triggers navigation or an action on click; hover feedback and click-interactivity are separate concerns and hover should not be conditioned on the row being actionable.
    when: Any data table with more than a few columns, where horizontal eye-tracking across a row is a real reading task.
  - id: selection-checkbox-header-select-all
    rule: A multi-select table's checkbox column renders a checkbox in the column header itself that selects/deselects all visible rows at once, in addition to each row's own checkbox. When a table has both expandable rows and row selection, the expand affordance renders to the left of the selection checkbox, not the other way around, so the two controls don't compete for the same leading position.
    when: Any table supporting multi-row selection via checkboxes.
  - id: zero-results-vs-empty-state
    rule: Treat "no data exists yet" and "a filter/search returned zero matches" as two distinct states with different messaging, not one generic empty-table treatment. A true empty state (nothing created yet) explains what the state is and, if useful, how to create the first item. A zero-results state (filtered/searched to nothing) should reference the applied filter/search directly so the user understands why nothing matches and how to adjust it — e.g. naming the specific filter or region rather than a bare "No results."
    when: Any table or list that supports filtering/searching, whenever it renders with zero rows.
  - id: frozen-column-shadow-edge
    rule: "A frozen/pinned first column in a wide, horizontally-scrollable table needs a visible shadow on its trailing edge once the table is scrolled. The shadow reads the frozen column as a layer sitting above the scrolling body, not just a static column with a hard border. Get the stacking order right: the frozen column sits above the scrolling body but below the sticky header at their shared corner cell, or the two will visually bleed into each other."
    when: Any wide table (many columns, requires horizontal scroll) where a leading identifier column (name, ID) is pinned so it stays visible during that scroll.
  - id: striped-rows-readability
    rule: Alternating row background colours (zebra striping) is a real, legitimate readability aid for wide tables with many rows — it helps a user's eye stay on one row while reading across many columns. It's optional craft, not a hard requirement, and should be paired with (not a substitute for) adequate row height and cell padding, which do more of the actual readability work.
    when: A table with enough columns that horizontal row-tracking is genuinely difficult (wide tables), especially at higher row density.
  - id: bulk-action-toolbar-on-selection
    rule: Once one or more rows are selected, a contextual toolbar appears showing the selection count (e.g. "3 selected", optionally "of 120") and the actions applicable to the selected set — either replacing the table's standard toolbar in place, or appearing as a distinct toolbar positioned above the table, both real conventions. The toolbar always offers an explicit cancel/deselect-all control, not just an implicit clear on next navigation. While the toolbar is active, per-row single-action controls (inline icon buttons, row overflow menus) are disabled, so a user can't act on one row via its own controls and the bulk toolbar at the same time. Consolidate more than a couple of bulk actions into a dropdown rather than a long row of buttons.
    when: Any table supporting multi-row selection via checkboxes, once at least one row is selected (see selection-checkbox-header-select-all for the checkbox mechanics themselves).
  - id: column-resize-handle-and-keyboard-access
    rule: "A resizable column's trailing edge shows a resize cursor (the horizontal double-headed arrow, `col-resize`) on hover over a real, deliberately-sized hit area — not just the visible 1px border line itself. Double-clicking that edge auto-fits the column to its content width. Dragging while holding Shift takes width from the immediately adjacent column instead of changing the table's total width. Column resize must not be drag-only: once a column header is focused, a resize action should be reachable by keyboard (for example, Alt+Left/Right resizes the focused column) — arrow keys alone are reserved for header-to-header navigation, so resizing needs a modifier to avoid colliding with that. Where the resizable element is a general split pane rather than a table column, follow the WAI-ARIA APG Window Splitter pattern instead (`role=\"separator\"`, `aria-valuenow`/`aria-valuemin`/`aria-valuemax`, plain Arrow keys move it, Enter toggles collapse) — that pattern can use bare arrow keys because a splitter has no competing header-navigation semantic to protect."
    when: Any data-grid/table column with a drag-to-resize affordance on its header edge, or a split-pane divider being modeled as a general resize affordance.
defining:
  - sort-cycle-and-indicator
  - pagination-vs-infinite-scroll
  - row-hover-always-on
  - selection-checkbox-header-select-all
  - zero-results-vs-empty-state
  - frozen-column-shadow-edge
  - striped-rows-readability
  - bulk-action-toolbar-on-selection
  - column-resize-handle-and-keyboard-access
---

## About

infinite scroll, row hover/selection, frozen columns — that separate a professional data table from a generic one.
