---
id: list-detail-layout
name: List-Detail (Master-Detail) Layout
summary: A list of items alongside the selected item's detail — email clients, admin panels, most SaaS record browsers.
scope: component
appliesTo:
  - list-detail
  - master-detail
  - split view
  - two-pane
  - admin panel
  - inbox layout
  - side panel
  - drawer edit
  - create in panel
requirements:
  - id: collapse-to-single-column
    rule: A two- or three-pane split view (list, and optionally a nested detail-of-detail) collapses to a single visible pane below a real width threshold, with navigation into the next pane replacing the current view rather than showing panes side by side. A split layout should only be offered in a 'regular' (wide) viewport class — not forced into a compact one.
    when: Any list-detail layout rendered at a viewport too narrow to give each pane usable width (roughly tablet-portrait and below).
  - id: persistent-selection-highlight
    rule: The currently-selected list item stays visibly highlighted in the list pane for as long as its detail is showing — including after navigating deeper (e.g. into a nested reply/sub-item) or returning from another view. This is explicitly named as an orientation requirement, not decoration.
    when: Any list-detail layout, at all viewport widths where the list pane remains visible alongside its detail.
  - id: scroll-position-preserved-on-return
    rule: When a collapsed (single-pane) list-detail layout navigates back from the detail view to the list, the list's prior scroll position and selection state should be restored, not reset to the top. No platform spec states this explicitly for list-detail specifically, but it follows directly from HIG's own selection-persistence requirement above applied to the collapsed case, where the list pane briefly leaves and re-enters view rather than staying visible throughout.
    when: Any collapsed (single-pane, navigate-in/navigate-back) list-detail layout on a narrow viewport.
  - id: edit-in-panel-over-list
    rule: "Open creating and editing a record in a side panel or drawer over the list, so the person keeps their place and sees the change land in the list. Use a full page only when the record needs the whole screen."
    when: "Any list or table of records that people create or edit."
defining:
  - collapse-to-single-column
  - persistent-selection-highlight
  - scroll-position-preserved-on-return
fitsPages:
  - dashboard
  - app
avoidPages:
  - landing
  - marketing
---

## About

Keep the list and its selected detail coordinated across screen sizes.
