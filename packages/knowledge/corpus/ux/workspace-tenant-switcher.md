---
id: workspace-tenant-switcher
name: Workspace / Tenant Switcher
summary: The control that lets a signed-in user move between the distinct organizations/workspaces/tenants they belong to (Slack workspaces, Notion workspaces, GitHub orgs, Vercel teams, GCP projects) — a persistent identity-and-context control, not a page navigation item.
scope: component
appliesTo:
  - workspace switcher
  - tenant switcher
  - organization switcher
  - team switcher
  - context switcher
  - multi-tenant
  - account switcher
  - sidebar workspace switcher
requirements:
  - id: switcher-affordance-persistent-explicit-actions
    rule: The switcher must be a persistent, always-visible control (typically top of the primary sidebar/nav, not buried in a settings page) that shows the current workspace's identity (name and/or logo) and opens a list of every workspace the user belongs to. Creating a new workspace and joining/adding another account must be distinct, explicitly labelled actions inside that same control, not merged ambiguously into the membership list.
    when: Any product where a signed-in user can belong to more than one workspace/organization/tenant.
  - id: searchable-list-at-scale
    rule: Once a user's membership count grows past what fits on one screen, the switcher needs a search/filter affordance and a way to separate recently-used workspaces from the full list — a flat, unfiltered list stops being scannable at that point.
    when: Switcher UIs for context/tenant selection expected to scale past a handful of memberships.
  - id: tenant-visual-differentiation-poka-yoke
    rule: Give each workspace/tenant a distinct, persistent visual identity (name, logo, or colour) surfaced everywhere that identity matters — the switcher control itself, and any high-consequence surface such as a destructive-action confirmation or a production-affecting setting — so that acting in the wrong tenant is structurally hard to do by mistake, not just caught and messaged after the fact.
    when: Any product where the same action (delete, billing change, production deploy) exists identically in more than one tenant and picking the wrong one has real consequences.
  - id: switch-updates-route-not-just-client-state
    rule: Switching tenant/workspace must update the URL/route to reflect the new context — a real, shareable, deep-linkable tenant-scoped URL — not just an in-memory client-state flip, so a page reload, a shared link, or a back-button press lands the user in the tenant they expect rather than silently reverting to the previous one.
    when: Any workspace/tenant switcher in a web app with routable URLs.
  - id: direct-index-keyboard-switching
    rule: For users who habitually switch among the same small set of tenants, offer a keyboard shortcut to jump directly to a specific, previously-visited workspace by position/index, not just cycle to the next/previous one. This is a power-user addition on top of the persistent visible switcher (not a substitute for it).
    when: Any workspace/tenant switcher used frequently enough that pointer-driven switching becomes a habitual friction point.
defining:
  - switcher-affordance-persistent-explicit-actions
  - searchable-list-at-scale
  - tenant-visual-differentiation-poka-yoke
  - switch-updates-route-not-just-client-state
fitsPages:
  - dashboard
  - app
avoidPages:
  - landing
  - marketing
---

## About

Use the app shell guidance for top-bar actions and responsive behaviour, and the settings guidance for workspace preferences. The switcher selects the current workspace.
