---
id: surface-and-flow-polish
name: Surface & Flow Polish
summary: Craft conventions for whole-surface behaviours that span multiple components — theme switching, mobile-specific chrome, in-app search, drag-and-drop reordering, and nested-scroll containment.
scope: pattern
appliesTo:
  - dark mode
  - theme switch
  - theme toggle
  - flash of wrong theme
  - FOUC
  - bottom sheet
  - mobile modal
  - safe area
  - notch
  - pull to refresh
  - search
  - autocomplete
  - autosuggest
  - debounce
  - recent searches
  - drag and drop
  - drag handle
  - reorder
  - drop target
  - scroll chaining
  - overscroll-behavior
  - nested scroll
  - modal scroll
  - rubber band
  - bounce effect
  - scroll containment
  - floating button
  - floating bar
  - overlap
  - covered content
requirements:
  - id: theme-switch-transition
    rule: A theme (light/dark) toggle should cross-fade or wipe between the old and new state rather than snapping instantly — use the View Transitions API's `document.startViewTransition()`, which snapshots the old state and animates it out (opacity 1 to 0) while the new state animates in (0 to 1) by default; a circular reveal expanding from the toggle button is a common, real refinement on top of the default cross-fade. In React, force the state change synchronously inside the transition callback (e.g. `flushSync`), or the browser may snapshot before the new theme actually applies.
    when: Any user-triggered light/dark theme toggle.
  - id: theme-flash-prevention
    rule: Prevent a flash of the wrong theme on page load by reading the stored/system theme preference and applying the corresponding class/attribute to the document root inside a blocking inline `<script>` in `<head>`, before first paint — never rely on a component-mounted effect (e.g. React `useEffect`) to apply the initial theme, since that runs after the first paint and produces a visible flash.
    when: Any app with a persisted or system-detected theme preference and server-rendered or static initial HTML.
  - id: theme-toggle-two-vs-three-state
    rule: 'A theme toggle has a real, actively-debated choice between two states (light/dark only) and three (light/dark/system). The two-state case: simpler, always shows the current concrete state. The three-state case, and the stronger argument: a two-state toggle creates a dynamic deadlock — if the OS is currently in dark mode and the user wants to re-enable automatic system-sync, a two-state control has no way to express that; it can only show "currently dark," not "following the system." Default to three states (light / dark / system) unless the product has a specific reason to keep the control binary.'
    when: Any settings surface offering theme choice, not just a quick-toggle icon in a header (where a simpler binary toggle may be a deliberate, acceptable tradeoff for space).
  - id: bottom-sheet-vs-modal-mobile
    rule: On a mobile/small-screen viewport, prefer a modal bottom sheet (slides up from the bottom edge, keeps some of the underlying context partially visible) over a centred modal dialog for menus, simple choices, and moderate-length content. On a larger viewport, switch back to a standard dialog or menu; a bottom sheet becomes less appropriate once screen space is no longer the binding constraint.
    when: Any modal-style interruption (menu, simple choice, short form) being generated with both mobile and desktop breakpoints in scope.
  - id: safe-area-inset-handling
    rule: "Any fixed, sticky, or full-screen-overlay element positioned against a screen edge (a bottom navigation bar, a full-screen modal, a fixed header) must account for device safe areas (notches, rounded corners, home indicators) using the CSS `env(safe-area-inset-*)` values, combined with a baseline padding via `max()` so both notched and non-notched devices get sensible spacing — e.g. `padding-bottom: max(16px, env(safe-area-inset-bottom))`. Requires `viewport-fit=cover` in the viewport meta tag, or the inset values resolve to zero. Only apply this to edge-anchored fixed/sticky/full-screen elements — normal in-flow content doesn't need it."
    when: Any fixed, sticky, or full-viewport-overlay element anchored to a screen edge, on a target that includes notched/rounded-corner mobile devices.
  - id: pull-to-refresh-affordance
    rule: A pull-to-refresh gesture needs visible pull progress (a resistance/rubber-band effect as the user drags, and a spinner or indicator that fills in or activates once the release threshold is crossed) before the refresh actually triggers — release-to-refresh should never fire from a bare touch-move with no visual feedback along the way. No single universal pixel threshold exists across implementations (values vary by platform/library); treat the exact distance as a tunable detail, not a fixed convention to copy.
    when: Any list or feed view implementing a native-style pull-to-refresh gesture.
  - id: search-debounce-timing
    rule: Debounce a search-as-you-type input before firing a query — roughly 200ms is the tighter end of the real recommended range, with wider implementations reasonably ranging 200-300ms depending on dataset size and result latency. Never debounce past ~300ms without a specific reason — longer delays read as the interface not responding to input.
    when: Any search input that queries as the user types, rather than only on explicit submit.
  - id: search-scoped-default-unscoped
    rule: If a search interface supports scoping (searching within a specific category/section vs. everywhere), the default autocomplete suggestion for a typed query should be the unscoped, everywhere version — a user should only end up inside a scope if they explicitly chose it, never as a side effect of which suggestion happened to be first.
    when: Any search UI offering scoped search alongside general/global search.
  - id: search-zero-state-recent-searches
    rule: The empty/zero state of a search input (focused, before any text is typed) should show the user's own recent searches, not a blank dropdown — recent searches act as recognition cues, and recognition is easier for users than free recall. Each recent-search entry should have its own inline clear affordance (an X), separate from a bulk "clear all" action, so a user can remove one irrelevant entry without losing the rest.
    when: Any search input with a stored history of the user's own prior queries.
  - id: drag-handle-visibility
    rule: When dragging is a primary action on an entity (not incidental), give it a visible, always-present drag-handle icon on the entity — don't hide it behind hover. Minimum touch target 24x24px when the handle is the entity's only draggable affordance; it can shrink to 16px minimum when the handle is a secondary "delighter" alongside another primary action. Entities where dragging is already implied by the object type (cards, kanban columns, tree items) don't strictly need an explicit handle icon, though adding one is still acceptable.
    when: Any list, board, or tree item that supports drag-based reordering or re-parenting.
  - id: drag-drop-movement-vs-shadow-feedback
    rule: "Two real, differing approaches exist for showing drag-and-drop feedback, and the right one depends on whether natural movement is achievable in the layout. Movement-based: animate other items sliding out of the way as the dragged item moves, animate the final drop into place, and avoid drop shadows/line markers/snapping entirely — the physical motion itself communicates position, and snapping breaks the illusion of moving a real object. Explicit-cue-based: use visible drop-target highlighting and other explicit affordances — appropriate when natural movement isn't achievable (e.g. dragging between disconnected containers/columns where nothing can visibly \"make way\"). Pick movement-based within a single reorderable list; pick explicit-cue-based across separated drop zones."
    when: Any drag-and-drop reordering or cross-container drop interaction.
  - id: scroll-chaining-containment
    rule: "Any independently-scrollable container nested inside another scrollable ancestor (a modal body, a side panel, a dropdown/select list, a scrollable card within a larger scrollable page) must set `overscroll-behavior: contain` — or the axis-scoped `overscroll-behavior-y`/`overscroll-behavior-x` variant when chaining only matters on one axis — so scrolling it to its own boundary doesn't chain into scrolling the ancestor behind it. `contain` and `none` are not interchangeable: `contain` stops the chaining but still shows the browser's native bounce/glow effect locally, inside the container's own boundary; `none` suppresses that local effect too. Default to `contain` — it fixes the actual chaining bug without disabling the platform-native rubber-band affordance users expect — and reach for `none` only when the local bounce itself is undesirable (e.g. a fixed-height custom widget where the effect reads as broken chrome rather than a scroll cue)."
    when: Any independently-scrollable container nested inside another scrollable ancestor.
  - id: floating-layer-never-covers-content
    rule: "A floating tab bar, button, chat pill or toast must not cover content the person needs: reserve its height at the end of the scroll so the last item can scroll clear of it, and place a toast away from the values it reports on."
    when: "Any element that floats over scrolling content."
defining:
  - theme-switch-transition
  - theme-flash-prevention
  - theme-toggle-two-vs-three-state
  - bottom-sheet-vs-modal-mobile
  - safe-area-inset-handling
  - search-debounce-timing
  - drag-handle-visibility
  - drag-drop-movement-vs-shadow-feedback
  - scroll-chaining-containment
---

## About

Define what starts each interaction, what happens, and how the system confirms it, including repeated behaviour where relevant.
