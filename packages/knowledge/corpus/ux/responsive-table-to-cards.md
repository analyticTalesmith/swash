---
id: responsive-table-to-cards
name: Responsive Table To Cards
summary: "How a data table behaves on a narrow screen: rows collapse to cards or stacked rows that show only what the user needs first, and tapping discloses the rest, with no horizontal scroll."
scope: pattern
appliesTo:
  - table
  - data table
  - mobile
  - narrow
  - responsive
  - cards
  - row
  - collapse
  - disclose
  - expand
  - horizontal scroll
  - library
  - catalogue
requirements:
  - id: table-to-cards-narrow
    rule: Below the table's breakpoint (start at 640px and tune per table), rows become cards or stacked rows with no horizontal scroll. Each card shows the row's primary identifier, its status and one or two key values; everything else is disclosed on tap (expanded in place, a sheet or a detail view). The collapsed form carries the same data and meaning as the table, not a different dataset.
    when: Any table with more than three columns that is shown at phone width.
  - id: card-row-keeps-actions
    rule: "A collapsed row keeps what the table offered: selection, the row's actions and the bulk-action bar still work, and every tap target is at least 40px. Disclosure is a visible control, not a hidden gesture."
    when: A table whose rows are selectable or have per-row actions, shown at phone width.
defining:
  - table-to-cards-narrow
  - card-row-keeps-actions
fitsPages:
  - app
  - dashboard
---

## About

Mobile-first handling of the browse-and-act screen.
