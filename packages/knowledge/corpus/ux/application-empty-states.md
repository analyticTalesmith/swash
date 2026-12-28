---
id: application-empty-states
name: Application Empty States
summary: Cross-cutting guidance for any view — dashboard, kanban board, file manager, calendar, not just a table or list — that can render with zero items.
scope: pattern
appliesTo:
  - empty state
  - no results
  - zero items
  - nothing here
  - no data yet
  - first run
  - blank slate
  - filtered to zero
  - setup checklist
  - onboarding checklist
  - first home
requirements:
  - id: empty-state-pairs-reason-with-action
    rule: Every empty state must pair a plain-language reason the view is empty with a concrete next action — never a bare "No results" or "Nothing here yet" with no path forward. A bare message like that leaves the user unable to tell whether the view is broken or correctly empty, and gives them nothing to do about it either way; naming the reason (nothing created yet, filter excludes everything, search matched nothing) and the next action (create one, clear the filter, adjust the search) resolves both problems at once.
    when: Any view — table, dashboard, kanban board, calendar, file browser — rendering with zero items to show.
  - id: first-run-vs-filtered-zero-distinct-messaging
    rule: A first-run empty state (nothing has been created yet) and a filtered-to-zero state (items exist but the current filter or view hides all of them) need distinct messages and calls to action, prompting creation for the first and clearing or adjusting the filter for the second. Apply this to tables and lists as well as other surfaces, such as a dashboard with no widgets versus a date range excluding all data, a board with no cards versus a filter matching none, or a calendar with no events versus a filtered range with none.
    when: Any non-list surface (dashboard, kanban board, calendar, file manager) that can be empty either because nothing has been created yet or because an active filter/view setting hides everything that exists.
  - id: first-home-setup-checklist
    rule: "When setup leaves steps for later (business details, identity checks, connecting an account, a profile photo), the first home shows them as a short setup checklist with how many are done, each item opening its own step, rather than an empty screen or a block on the whole home. The checklist goes away once it is done or dismissed."
    when: "The first home a person reaches after a short sign-up that deferred some setup steps."
defining:
  - empty-state-pairs-reason-with-action
  - first-run-vs-filtered-zero-distinct-messaging
fitsPages:
  - dashboard
  - app
---

## About

Apply the same distinction across filtered tables, lists, and other surfaces.
