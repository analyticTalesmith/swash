---
id: app-shell-layout
name: App Shell (Persistent Navigation Frame)
summary: The persistent outer frame every page in an app lives inside — top bar, primary navigation (sidebar or drawer), content area — distinct from any single page's own content.
scope: component
appliesTo:
  - app shell
  - navigation drawer
  - sidebar
  - top bar
  - shell bar
  - bottom navigation
  - settings home
  - notifications home
  - information architecture
  - sidebar size
  - feature names
  - consistent flows
requirements:
  - id: drawer-to-modal-breakpoint
    rule: A standard (always-visible, pushes content) navigation drawer should switch to a modal (overlay, dismissible) drawer once the viewport narrows below a defined breakpoint — Material's own reference point is roughly 600dp width. Below that, persistent side navigation stops being viable without eating unacceptable content width.
    when: Any app shell using a persistent side navigation drawer, evaluated against the current viewport width.
  - id: no-simultaneous-drawer-and-bottom-nav
    rule: Never show a side navigation drawer and a bottom navigation bar at the same time as two competing first-level navigation systems — toggle between them by viewport class (drawer/sidebar on regular-width, bottom nav on compact-width), don't layer both.
    when: Any app shell responsive enough to need both a wide-viewport and narrow-viewport navigation strategy.
  - id: top-bar-global-actions-trailing
    rule: "Global, app-wide actions (search, notifications, user/account menu) live in the trailing (right, in LTR) end of the persistent top bar — a real, named convention some systems formalize as a 'shell bar' distinct from any page-specific header content. Under space pressure, collapse in this order: the search field collapses/shrinks first (e.g. to an icon that expands on activation), then remaining shell actions move into an overflow menu, with the user/account menu staying visible longest since it's the most identity-anchoring element."
    when: Any app shell's persistent top bar, at any viewport width where all global actions can't fit at full size.
  - id: icon-only-actions-need-accessible-names
    rule: Any icon-only control in the top bar (a bell for notifications, a magnifying glass for search, a hamburger for the drawer toggle) needs a real accessible name — via a visible tooltip or an `aria-label`/equivalent — so it remains understandable to assistive technology even though it carries no visible text label.
    when: Any icon-only interactive control in the app shell's top bar or navigation.
  - id: one-home-per-kind
    rule: "Give settings, notifications and saved items one home each. Settings live behind the account or workspace menu, with personal, workspace and project settings as labelled sections of that one home. A setting people change often may also sit beside the work, but it changes the same setting."
    when: "Any app with settings at more than one level, or with notices and saved things."
  - id: one-name-per-feature
    rule: "A feature reached from several places keeps one name and leads to the same place. Two names or two layouts for one thing make people think there are two things."
    when: "Any feature with more than one entry point."
  - id: one-shape-per-kind-of-task
    rule: "Give every task of the same kind the same shape: every money movement the same steps, every product area the same hub layout, every report the same frame. People learn one and can use the rest."
    when: "Apps with several flows, areas or reports of the same kind."
  - id: sidebar-holds-daily-places
    rule: "A web app's sidebar shows the places people work in daily, about five to eight. Put the rest into labelled groups, a menu or a space of their own, or let people hide the ones they do not use."
    when: "The main sidebar of a web app."
defining:
  - drawer-to-modal-breakpoint
  - no-simultaneous-drawer-and-bottom-nav
  - top-bar-global-actions-trailing
fitsPages:
  - dashboard
  - app
avoidPages:
  - landing
  - marketing
---

## About

Place global actions in the top bar and adapt the shell to the available screen size.
