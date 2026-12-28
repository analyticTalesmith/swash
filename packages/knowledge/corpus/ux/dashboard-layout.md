---
id: dashboard-layout
name: Dashboard Layout
summary: The macro-structure of an analytics/operational dashboard view — persistent app-shell chrome plus a content area of cards/widgets/charts.
scope: component
appliesTo:
  - dashboard
  - app shell
  - admin panel
  - analytics
  - widgets
  - sidebar
  - side nav
  - quick actions
  - kpi tiles
  - figure tiles
  - comparison
  - insight
  - time range
  - range chips
requirements:
  - id: app-shell-three-region-structure
    rule: "Structure the persistent chrome as three distinct regions with distinct responsibilities: a top header (primary actions, branding, global search/notifications/profile), a left side nav (hierarchical, collapsible product navigation), and the main content area. Don't blend these responsibilities into one region — e.g. don't bury primary navigation in the header alongside branding."
    when: Any dashboard or admin-panel view with more than a handful of top-level sections to navigate between.
  - id: f-pattern-priority-placement
    rule: Place the single most important metric or piece of information in the top-left of the main content area, not buried mid-page or lower-right. For right-to-left locales, mirror the highest-priority position to the top right.
    when: Any dashboard with more than one metric/widget competing for attention — decide which one earns the highest-priority position deliberately, don't leave it to grid-order accident. When several figures matter about equally, opening with a row of equal figure tiles is fine; order the row by importance in reading order.
  - id: critical-elements-visual-salience
    rule: Make the most important numbers/elements visually stand out — and prefer doing this by removing surrounding decoration (icons, borders, unnecessary chrome around a stat) over adding extra emphasis to the important element itself. A cluttered widget with a decorative icon competing next to its number is often less salient than a plain number on white space.
    when: Any dashboard widget or stat card where one number/value is the actual point and everything else is supporting chrome.
  - id: inline-secondary-info-no-navigation
    rule: Let users see supplemental/detail information about a chart or metric without leaving the dashboard screen (e.g. a hover tooltip on a chart point, an inline expand), rather than requiring navigation to a separate detail page for context that's naturally secondary to what's already visible.
    when: Any chart, graph, or summary metric where a user would plausibly want one level of extra detail without losing their place on the dashboard.
  - id: dashboard-actions-beside-state
    rule: "Put the few actions people most often take from the dashboard next to the state they act on, such as paying a bill beside the balance or replying beside a waiting message. A dashboard that only reports sends people hunting through navigation for the obvious next step."
    when: "Any dashboard or home overview in an app people use to get things done, not only to watch figures."
  - id: figure-needs-a-reference
    rule: "Give every figure on a dashboard something to read it against: the change from an earlier period, a target, a normal range or a limit. A bare number cannot be read as good or bad. Drop the figure if nothing can be said about it."
    when: "Any figure, tile or headline number on a dashboard."
  - id: plain-sentence-reading
    rule: "Where people must work out what a set of figures means, add one plain sentence that says what changed and why it matters, such as 'You spent 12% less on food than last month'. Keep it beside the figures it reads, and keep it true to them."
    when: "A dashboard whose figures people check to understand how things are going rather than to monitor a live system."
  - id: range-control-beside-its-chart
    rule: "Put the time range control, such as 1D, 1W, 1M, All, right under or beside the chart it changes, and name the chosen range in the figure's label. A range control far from its chart reads as a global filter."
    when: "Any chart or figure whose period can be changed."
  - id: dashboard-true-on-changed-data
    rule: "On a dashboard whose data changes, work out every sentence, title, status and label from the data, and try the page on data it was not built on: better, worse, flat, a problem that has ended, and data that stops. Each sentence is still true, a recovery is said as plainly as a failure, a cause is called likely only with its evidence, things that went wrong together are shown as possibly one problem, labels still fit and no panel is left empty."
    when: "Any dashboard whose data changes after it is built, whether it refreshes monthly or live."
defining:
  - app-shell-three-region-structure
  - f-pattern-priority-placement
  - critical-elements-visual-salience
  - inline-secondary-info-no-navigation
fitsPages:
  - dashboard
  - app
avoidPages:
  - landing
  - marketing
---
