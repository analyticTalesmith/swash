---
id: dashboard-widget-craft
name: Dashboard Widget Craft
summary: Widget/card-level craft for dashboards.
scope: pattern
appliesTo:
  - dashboard
  - widget
  - card
  - grid
  - real-time
  - live data
  - staleness
  - freshness
  - refresh
  - error boundary
  - drill down
  - polish
  - craft
  - usage limit
  - quota
  - sparkline
requirements:
  - id: widget-sizing-grid
    rule: Give dashboard widgets a small set of fixed, named sizes with a fixed aspect ratio each (e.g. a 1:1 small widget and a 2:1 large widget for chart-heavy content), not arbitrary free-resize. Use a fixed height across both sizes so rows stay visually aligned regardless of which size widgets a row mixes. Keep widget titles short enough to never wrap or truncate at the smallest size (for example, ~23 characters). For the grid itself, size columns by a minimum-column-width rule rather than a fixed count, so the layout reflows cleanly as columns are added/removed responsively.
    when: Any dashboard with more than 2-3 widgets sharing one grid.
  - id: widget-staleness-freshness-indicator
    rule: "Pair any 'time since update' display with an exact timestamp, not a bare relative string alone (e.g. show 'Data as of 10:42 AM' rather than only 'Updated 3 minutes ago') — relative-only text goes stale itself if the user doesn't refresh the page. Set an explicit staleness threshold and visually flag data as delayed once past it (a dimmed value, a warning-colored badge) rather than silently continuing to present it as current. Scale the detail shown to the audience: a simple 'Live / Stale / Paused' label for general users, a fuller update-attempt log for power users/analysts who need it."
    when: Any widget whose data updates on a schedule shorter than a typical page session (polling, websocket push, or periodic refresh).
  - id: widget-update-micro-animation
    rule: "When a live value changes, animate the transition rather than snapping instantly — a fade or count-up over roughly 200-400ms is enough to register as 'this changed' without becoming a distraction. When a ranked/ordered list re-sorts due to live data (e.g. leaderboard positions shifting), slide items to their new position in under ~300ms rather than re-rendering the list instantly, so users can track an item's movement instead of losing their place (a real named concern: change blindness)."
    when: Any widget value or ranked list that updates from a live data source while the user is looking at it.
  - id: widget-failure-isolation
    rule: Wrap each independent widget in its own error boundary so one widget's failure (a bad API response, an unexpected data shape) renders that widget's own error fallback in place, while every sibling widget keeps working normally — never let one widget's crash blank or break the whole dashboard. This is a real, granular application of the error-boundary pattern (the more granular the boundaries, the more resilient the page), not a single boundary wrapping the entire dashboard.
    when: Any dashboard composing 2+ independently-data-sourced widgets.
  - id: widget-drill-down-threshold
    rule: "Prefer showing one extra level of detail inline (a hover tooltip, an inline expand) over navigating to a separate page. Reach for a full detail view only when the drill-down content is itself complex enough to need its own layout (a full record, a filtered sub-list, a multi-chart breakdown) — and when you do navigate away, preserve the dashboard's own filter/time-range state so returning to it doesn't reset the user's context."
    when: Any dashboard widget offering a path to more detail than fits inline.
  - id: limit-as-used-of-total
    rule: "Show usage against a limit as 'used / total' with both values at the ends of the bar and when it resets underneath, such as '$0.00 / $120.00 · Resets in 4 days'."
    when: "Any quota, budget, allowance or plan limit."
  - id: sparkline-beside-its-number
    rule: "A small trend line with no axis is fine beside the current value and its change, which carry the reading. A chart standing alone with no values or axis is decoration; give it values or remove it."
    when: "Small charts in cards, rows and summaries."
defining:
  - widget-sizing-grid
  - widget-staleness-freshness-indicator
  - widget-update-micro-animation
  - widget-failure-isolation
  - widget-drill-down-threshold
fitsPages:
  - dashboard
  - app
avoidPages:
  - landing
  - marketing
---

## About

Covers how individual widgets size within the grid, communicate data freshness, animate on update, isolate failures from the rest of the dashboard, and hand off to detail views.
