---
id: audit-log-activity-timeline
name: Audit-Log / Activity-Timeline View
summary: An append-only, time-ordered event stream with actor/action/target semantics — Directus's Activity Log, GitHub's organization audit log, Stripe's activity logs, Retool's audit logs.
scope: component
appliesTo:
  - audit log
  - activity log
  - activity timeline
  - activity feed
  - event log
  - change history
  - revision history
  - actor
  - actor type
  - actor action target
  - who did what
  - append only
  - immutable log
  - tamper proof
  - diff view
  - before after
  - old value new value
  - audit trail
  - compliance log
  - system log
requirements:
  - id: actor-action-target-row-shape
    rule: "Render every log entry with a fixed shape: actor (who or what performed the action — explicitly labelled as a user, service account, or automation, never left ambiguous), a verb (created/updated/deleted/restored, etc.), a target (entity type plus a human-readable name/link), and a timestamp. Order the list newest-first."
    when: Any audit-log or activity-timeline view rendering a stream of discrete events.
  - id: relative-timestamp-with-absolute-tooltip
    rule: Display a relative time ("2 hours ago") as the default reading, but make the exact absolute timestamp available on hover/focus (a native <time datetime> -backed tooltip), not just one format alone.
    when: Any timestamp shown on an audit-log or activity-timeline entry.
  - id: diff-rendering-on-update-events
    rule: When an event represents a field-level update, render the specific old value and new value, not just a bare "N fields updated" label — struck-through/removed styling for what was replaced, highlighted-addition styling for what was added, before/after shown inline or in a compact grid.
    when: Any update-type event in the log where specific field values changed.
  - id: append-only-no-edit-delete
    rule: Never expose an edit or delete control on any logged entry, for any role, including full admins — the only actions offered on the log are read, filter, and export. Do not soften this to a confirmation-gated edit/delete; the correct mechanism is the control not existing, not a dialog that discourages using it.
    when: Any audit-log or activity-timeline view, at every permission level.
  - id: filter-by-actor-action-target-date
    rule: Support filtering the log by who did it, what kind of action, what it was done to, and when, exposed as composable filters rather than free-text search alone, so a user can narrow to e.g. every team.create action by a given actor in the last 7 days.
    when: Any audit-log or activity-timeline view with enough entries that scanning the full unfiltered stream isn't practical.
  - id: least-privilege-log-visibility
    rule: Scope who can view the audit log as its own access-control decision, separate from who can view the entities the log describes — grant the narrowest role that can do the job (a dedicated "view audit log"/report-viewer role) rather than defaulting to full-admin-only or organization-wide visibility.
    when: Any application deciding which roles can access its audit-log or activity-timeline view.
defining:
  - actor-action-target-row-shape
  - relative-timestamp-with-absolute-tooltip
  - diff-rendering-on-update-events
  - append-only-no-edit-delete
  - filter-by-actor-action-target-date
  - least-privilege-log-visibility
fitsPages:
  - dashboard
  - app
avoidPages:
  - landing
  - marketing
---
