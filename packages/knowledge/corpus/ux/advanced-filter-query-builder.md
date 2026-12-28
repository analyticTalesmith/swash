---
id: advanced-filter-query-builder
name: Advanced Filter / Query Builder with Saved Views
summary: Linear/Airtable/Jira-style compositional query construction — nested AND/OR condition groups plus saved views.
scope: component
appliesTo:
  - filter builder
  - query builder
  - advanced filter
  - nested filters
  - AND OR logic
  - condition groups
  - saved view
  - saved filter
  - faceted search
  - applied filters
  - filter chips
  - linear filters
  - jira saved views
requirements:
  - id: nested-and-or-condition-groups
    rule: An advanced filter builder lets a user add individual conditions (identifier + operator + value, e.g. "Priority is Urgent"), group them, and choose the logical operator (AND/OR) both within a group and between groups/conditions at the top level — and groups can nest inside groups, not just a single flat AND/OR toggle applied uniformly to every condition. Pre-fill a sensible default operator for each new condition (e.g. "is") rather than forcing the user to pick from scratch every time.
    when: Any view that lets a user construct a multi-condition query against a dataset, beyond a single flat filter list.
  - id: filter-field-appropriateness-and-priority
    rule: The fields offered as filterable conditions are not a raw dump of every database column — they must reflect what users actually decide by (based on user research rather than guesses), use labels users can predict the values of (a vague category name like "Item Type" performs worse than a concrete one), avoid internal/jargon codes without an explanatory affordance (tooltip) if unavoidable, and order general/high-level fields before specialized ones — and within a field's own values, sort numerically or by real priority rather than defaulting to alphabetical when that ordering doesn't match how users think.
    when: Any advanced filter/query builder, when choosing which fields to expose as filterable conditions and how to order them.
  - id: applied-filter-visibility-and-apply-timing
    rule: Once conditions are applied, show them in at least two places — the originating control itself stays in its selected state (a checkbox stays checked, a chip stays highlighted) and a dedicated applied-filters summary (chips, a count badge like "(3)") renders separately, so a user scanning results doesn't have to reopen the builder to know what's currently constraining them. Choose explicitly between interactive (results update immediately on each change — better for users without a clear target who benefit from real-time feedback) and batch (an explicit Apply button — better once a user already has several specific conditions in mind, and safer on slow-loading/mobile contexts) result-update timing, rather than defaulting to one without considering which task the surface serves. Whichever timing is chosen, a filter combination that produces zero results is a real, foreseeable risk with batch filtering specifically — mitigate it either by showing live per-facet result counts as conditions are added, or, at minimum, scroll the results view back to the top when a query returns zero matches so the empty state is immediately visible rather than landing on a blank scrolled-down viewport.
    when: Any advanced filter/query builder, for how applied conditions are surfaced and when results refresh.
  - id: saved-view-snapshot-shared-personal-layers
    rule: "A saved view captures the whole display configuration at save time (filters, visible columns/fields, grouping, sort/display preferences) as a snapshot — not a live link that changes if the underlying saved filter definition is edited elsewhere. Where the surface supports shared team context, use a two-layer model: an admin/owner-controlled shared baseline that all members start from, and a personal layer where an individual member's own adjustments apply only to their own session without mutating the shared baseline, with an explicit reset-to-shared affordance — trading consistency (everyone starts from the same setup) against flexibility (individual work preferences) deliberately, not accidentally collapsing one into the other."
    when: Any surface that lets a user save a filter/query configuration for reuse, especially where the configuration may be shared with a team.
defining:
  - nested-and-or-condition-groups
  - filter-field-appropriateness-and-priority
  - applied-filter-visibility-and-apply-timing
  - saved-view-snapshot-shared-personal-layers
fitsPages:
  - dashboard
  - app
avoidPages:
  - landing
  - marketing
---
