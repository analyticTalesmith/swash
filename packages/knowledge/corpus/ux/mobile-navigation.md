---
id: mobile-navigation
name: Mobile Navigation Patterns
summary: Navigation and chrome patterns for the smallest breakpoint — hamburger → drawer/sheet, bottom tab bar, priority-plus overflow, inline-compact — so mobile-first means mobile patterns, not a reflowed desktop header.
scope: component
appliesTo:
  - hamburger
  - drawer
  - sheet
  - bottom tab bar
  - tab bar
  - priority plus
  - overflow menu
  - mobile navigation
  - app bar
  - responsive header
  - ongoing activity
  - mini player
  - order status bar
requirements:
  - id: hamburger-toggle-button-aria-expanded
    rule: "Use a native <button> for the control that reveals mobile navigation, with aria-expanded reflecting its open or closed state."
    when: Any collapsed mobile navigation that requires a tap/click to reveal, at the smallest breakpoint.
  - id: hamburger-toggle-aria-controls
    rule: "The toggle button must carry aria-controls pointing to the id of the navigation container it discloses."
    when: Any collapsed mobile navigation toggle.
  - id: hamburger-toggle-precedes-nav-content-in-tab-order
    rule: "Place the toggle before the navigation links it discloses and before other primary interactive header content in DOM and tab order, so keyboard users reach the navigation control before the content it reveals."
    when: Any collapsed mobile navigation toggle placed within page header chrome.
  - id: hamburger-toggle-accessible-name
    rule: An icon-only hamburger toggle needs a real accessible name — either a visually hidden text node inside the button or an `aria-label` — commonly "Menu" or "Open navigation". An icon glyph alone conveys nothing to assistive technology or voice control.
    when: Any hamburger/menu toggle rendered as an icon without visible adjacent text.
  - id: hamburger-toggle-target-size
    rule: "Make the toggle at least 44 by 44 CSS pixels. WCAG 2.2 SC 2.5.8 Target Size (Minimum) requires at least 24 by 24 CSS pixels at AA, subject to its exceptions, such as inline links."
    when: Any touch-activated mobile nav toggle.
  - id: drawer-focus-trap-when-modal
    rule: When the revealed nav is presented as a modal overlay (drawer/sheet that visually covers page content), keyboard focus must be trapped inside it — Tab/Shift+Tab cycle only among its focusable elements while open, never escaping to content behind it.
    when: Any mobile nav drawer/sheet that renders as a modal overlay (as opposed to a non-modal, in-flow disclosure).
  - id: drawer-dismiss-on-escape
    rule: A modal drawer/sheet must close on Escape — this is an explicit, stated requirement of the modal dialog pattern, applied to a nav drawer implemented as (or behaving as) a modal dialog.
    when: Any modal mobile nav drawer/sheet, on Escape.
  - id: drawer-dismiss-on-backdrop-tap
    rule: "A modal drawer or sheet should close when its backdrop is tapped or clicked."
    when: Any modal mobile nav drawer/sheet with a visible backdrop.
  - id: drawer-return-focus-when-closed-without-navigating
    rule: "When a modal drawer closes without navigation, such as by Escape, backdrop tap, or re-activating the toggle, return keyboard focus to the toggle that opened it. When a link is activated, focus instead follows navigation to the new page or view."
    when: Any modal mobile nav drawer/sheet closing via Escape, backdrop tap, or re-toggling — not via activating a nav link.
  - id: drawer-accessible-name
    rule: A modal drawer/sheet (role `dialog`) requires an accessible name — an `aria-label` (e.g. "Main navigation") or `aria-labelledby` referencing a visible heading — as part of the modal dialog pattern's own required contract. A non-modal, in-flow `nav` region only needs an explicit accessible name when the page has more than one `nav` landmark, so assistive technology can distinguish them (a lone nav landmark is nameable by its `nav` role alone, per ARIA/HTML-AAM landmark-naming guidance) — don't over-require a label where there's nothing to disambiguate.
    when: Any revealed mobile nav container, modal (dialog) or non-modal (nav landmark).
  - id: drawer-link-order-mirrors-desktop
    rule: The order of links inside the mobile drawer should mirror the order of the same destinations in the desktop inline nav — don't silently re-prioritize or re-group navigation items just because they moved into a drawer. A user who learns the nav's structure on one breakpoint shouldn't have to relearn it on another.
    when: Any site/app whose mobile drawer and desktop inline nav expose the same set of destinations.
  - id: current-page-current-item-semantics
    rule: The nav item for the currently active PAGE carries `aria-current="page"` (drawer links, bottom tabs, priority-plus items, and inline-compact links that each represent a distinct page). This is specifically the `page` token of `aria-current` — a control representing the current in-page section/step should use a different `aria-current` token (e.g. `location`, `step`) or a pattern-specific mechanism, not `page`; and if a pattern is implemented with real ARIA tabs (`tablist`/`tab`/`tabpanel` roles rather than a set of page links), the correct current-item signal is `aria-selected` on the active `tab`, not `aria-current` at all.
    when: Any mobile navigation pattern rendering a control for the currently active page, section, or (if implemented as real ARIA tabs) tab.
  - id: bottom-tab-bar-destination-count-and-labels
    rule: "A bottom tab bar should hold 3 to 5 top-level destinations, each with a label visible at all times alongside its icon. Icon-only tabs can have ambiguous meanings and need accessible names."
    when: Any bottom tab bar used as the primary mobile navigation.
  - id: bottom-tab-bar-fixed-safe-area
    rule: "On the web, fix a bottom tab bar to the viewport's bottom edge and account for the device safe area with CSS env(safe-area-inset-bottom) so the home indicator or gesture bar does not obscure it."
    when: Any bottom tab bar implemented on the web, on a touch device with a home-indicator/gesture-bar safe area.
  - id: bottom-tab-bar-active-state-distinct-style
    rule: The currently selected bottom tab must differ from inactive tabs by an actual style change tied to its selected/current state (e.g. a filled vs. outline icon variant, a colour or weight change keyed off `aria-current`/`aria-selected`), not by `aria-current` alone, which communicates to assistive technology but is invisible to sighted users.
    when: Any bottom tab bar.
  - id: priority-plus-overflow-control
    rule: "In a priority-plus (progressive disclosure) nav, the items that don't fit inline collapse into an overflow control labelled \"More\" (or equivalent), itself following the same required contract as the hamburger toggle: a real button with `aria-expanded` reflecting whether the overflow list is open."
    when: Any priority-plus navigation where available inline width determines how many destinations show directly versus in overflow.
  - id: inline-compact-threshold
    rule: An inline-compact nav (destinations shown directly inline at the mobile breakpoint, no toggle/drawer at all) is only appropriate when there are 3 or fewer top-level destinations — beyond that, inline links at mobile width either wrap awkwardly or force type down to an unreadable size, and the pattern should switch to hamburger-drawer, bottom-tab-bar, or priority-plus instead.
    when: Choosing (or auditing) a mobile nav pattern for a site/app with a small, fixed set of top-level destinations.
  - id: desktop-nav-min-width-gate
    rule: The desktop-style always-visible inline nav must only render under a `min-width` media query at the tablet breakpoint or wider — it should never be the base-styles default that a `max-width` query then hides for mobile. Mobile-first means the compact pattern (drawer/tabs/overflow/inline-compact) is the default at the base breakpoint, and the desktop nav is the progressive enhancement layered on top via `min-width`.
    when: Any responsive nav implementation with both a mobile pattern and a desktop inline nav.
  - id: motion-respects-reduced-motion
    rule: Drawer/sheet open-close transitions and any bottom-tab or overflow-menu animation must respect `prefers-reduced-motion` (skip or drastically shorten the transition when set).
    when: Any animated mobile nav transition.
  - id: no-hover-only-affordances
    rule: "No mobile nav affordance may depend on `:hover` to be discoverable or usable — a drawer, tab bar, or overflow control whose sub-state only reveals on hover is unreachable on a touch device, which has no hover input channel. Implementations should gate hover-only enhancements behind the `(hover: hover)`/`(any-hover: hover)` CSS media features rather than assuming hover is always available."
    when: Any mobile nav affordance that might otherwise be gated behind `:hover`.
  - id: ongoing-activity-bar-above-tabs
    rule: "Show an ongoing order, upload, call or playback as a slim bar just above the tab bar, on every tab, that returns to it on tap. Reserve its height so it covers no content."
    when: "A mobile app with a tab bar and anything that keeps running while the person moves around."
defining:
  - hamburger-toggle-button-aria-expanded
  - drawer-focus-trap-when-modal
  - bottom-tab-bar-destination-count-and-labels
  - desktop-nav-min-width-gate
fitsPages:
  - app
  - dashboard
  - landing
  - marketing
  - portfolio
  - docs
---
