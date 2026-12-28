---
id: role-permission-matrix
name: Role/Permission Matrix
summary: A grid for assigning access, with roles as columns and permissions as rows.
scope: component
appliesTo:
  - role permission matrix
  - permission matrix
  - RBAC
  - role based access control
  - access control matrix
  - permission grid
  - roles and permissions
  - admin roles
  - custom roles
  - checkbox grid
  - least privilege
  - default deny
requirements:
  - id: roles-as-columns-grouped-rows
    rule: Structure the matrix with each role as a column and permissions as rows, grouped into logical categories (e.g. "repository access," "billing," "security management") rather than one flat list of permissions. Grouping is what keeps the matrix legible as the permission count grows.
    when: Any role/permission matrix UI, regardless of the number of roles or permissions.
  - id: tri-state-inherited-permission
    rule: Where a role's permissions can inherit from a base role or a parent scope and then be individually overridden, render the inherited-but-not-fully-set state as a third, visually distinct mixed/indeterminate state — not silently collapsed to checked or unchecked — so an admin can see at a glance which cells are explicit grants versus inherited defaults.
    when: Any role/permission matrix that supports role inheritance or scope-level defaults with per-cell overrides.
  - id: grid-keyboard-navigation
    rule: "Treat the matrix as a grid of interactive controls, not a data table of read-only cells: use the ARIA grid pattern's directional keyboard navigation (arrow keys move focus cell-to-cell, Home/End/Ctrl+Home/Ctrl+End jump within a row or to the grid's extremes) with a single roving tab stop into the widget, not Tab-per-checkbox."
    when: Any role/permission matrix built from individually focusable controls (checkboxes, toggles) rather than static text.
  - id: default-deny-new-role
    rule: A newly created role or column must start with zero permissions checked (a deny-all baseline) rather than pre-populated from a template or copied role, with permissions added only as explicitly granted.
    when: Creating a new role/column in a role/permission matrix.
defining:
  - roles-as-columns-grouped-rows
  - tri-state-inherited-permission
  - grid-keyboard-navigation
  - default-deny-new-role
fitsPages:
  - dashboard
  - app
avoidPages:
  - landing
  - marketing
---

