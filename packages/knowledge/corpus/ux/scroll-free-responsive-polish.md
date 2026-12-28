---
id: scroll-free-responsive-polish
name: Scroll-Free Responsive Layout & Position Controls
summary: Responsive layout craft that avoids relying on horizontal scrolling as the primary or only way to reach content, replacing it with explicit, discoverable, keyboard-operable position controls (reflow/stacking, pause+prev/next+position-indicator, overflow-to-menu), supporting WCAG Reflow and Focus Not Obscured requirements.
scope: pattern
appliesTo:
  - horizontal scroll
  - reflow
  - responsive table
  - table stacking
  - card transform
  - carousel
  - slider
  - position indicator
  - pause button
  - tab overflow
  - more menu
  - scroll affordance
  - two-dimensional scrolling
  - focus not obscured
requirements:
  - id: reflow-2d-scroll-exception
    rule: "Content must be usable without scrolling in two dimensions at once: a 320px-wide viewport must not require horizontal scrolling for vertically-flowing content, and a 256px-tall viewport must not require vertical scrolling for horizontally-flowing content. The one real, scoped exception is content that genuinely requires two-dimensional layout for its meaning (a data table, a spreadsheet, a map, an image) — but the exception applies only to that specific element's own container, never to the page around it. A wide table may scroll sideways inside its own box; the article or page containing it must still reflow normally."
    when: Any layout decision about whether a wide element (table, toolbar, dashboard grid) is allowed to require horizontal scrolling, and at what scope.
  - id: table-responsive-alternatives
    rule: "When a data table is too wide for the viewport, prefer a real alternative to bare horizontal scroll, chosen by whether the data is comparable across rows: (1) Stacking — each row becomes a vertically-stacked block of label:value pairs, appropriate when rows are independent, non-comparable items (e.g. a cart); using `display: flex`/`grid` to restructure the table breaks native table semantics for screen readers in older browsers (Chrome 80+/Edge now preserve them, but verify the actual support baseline before relying on it). (2) Accordion — show only the primary column, hide the rest behind a per-row expand toggle; requires toggling `aria-hidden` on the collapsed content so assistive tech doesn't read hidden columns. (3) Toggleable columns — let the user show/hide individual columns via checkboxes, preserving cross-row comparability while reducing width. If horizontal scroll is used anyway (data genuinely needs row-to-row comparison), the scroll container needs `tabindex=\"0\"` to be keyboard-reachable — native table markup with `overflow: auto` is not keyboard-scrollable by default — plus a visible scroll cue (shadow or helper text), since OS scrollbars are often hidden on mobile and give no visual signal a table extends further."
    when: Any data table wider than its viewport, deciding how (not whether) to handle the overflow.
  - id: horizontal-scroll-container-risks
    rule: "Treat a horizontal-scroll container (carousel, scroll-snap row, overflow-x list) as a real accessibility risk to design around, not a neutral layout tool — it introduces several concrete, documented problems: keyboard users often can't reach or operate it at all without explicit engineering; a focused item that isn't fully scrolled into view risks failing WCAG 2.4.11 (Focus Not Obscured Minimum); in-page browser text search can find a match inside the container with no visual indicator of where to scroll to see it; voice-control users have extra difficulty identifying and operating the region; and users perceive ANY horizontal-scroll region as a dismissable \"carousel,\" causing them to skip past genuinely functional content placed inside one. Default to a layout that doesn't require horizontal scrolling at all (stacking, wrapping, pagination) unless the content is genuinely sequential/browsable (a real carousel use case), not just \"there wasn't room.\""
    when: Any decision to use overflow-x/scroll-snap for a row of cards, images, or controls, before committing to it as the layout solution.
  - id: carousel-pause-and-keyboard-control
    rule: An auto-rotating carousel (any content that moves/auto-updates for more than 5 seconds) must have a visible pause/stop control, not rely only on pause-on-hover or pause-on-focus, since a pointer-only mechanism doesn't satisfy this for non-pointer users. Put the play/pause button first when tabbing into the carousel, and have its label name what pressing it will do ("Stop slide rotation" / "Start slide rotation"). Rotation must stop as soon as keyboard focus enters the carousel or the pointer hovers over it, and must never auto-resume — only an explicit user action restarts it. Next/previous slide buttons must not themselves move keyboard focus, so a user can activate them repeatedly without having to re-navigate. Give each slide an accessible name identifying its position when no unique content label exists (e.g. "3 of 10") as a real, working alternative to a purely visual position indicator.
    when: Any auto-rotating carousel or slider, or a manually-advanced one with a position indicator.
  - id: carousel-partial-visibility-affordance
    rule: When a horizontally-scrollable row of items IS the right choice (a real carousel use case, not a table substitute), signal that more content exists by leaving the item at each edge only partially visible, rather than cropping cleanly at the viewport boundary — a fully-visible last item with nothing peeking in from the edge reads as "the end," not "scroll for more." Horizontal scrolling is inherently less discoverable than vertical scrolling on the web, so this partial-visibility cue should be paired with, not replace, an explicit visible affordance (arrows, dots, or a scroll-progress indicator) — don't rely on the edge-peek alone as the only signal.
    when: Any horizontally-scrollable content row (carousel, card rail) where scroll is the chosen, appropriate interaction.
  - id: tab-overflow-more-menu
    rule: "When a horizontal tab bar has more tabs than fit the viewport, relocate the tabs that don't fit — starting from the trailing end — into a \"More\" overflow tab/menu, rather than wrapping tabs to a second line or scrolling the tab bar itself (tabs shouldn't wrap or stack). Selecting an item from the overflow menu should move that tab into the visible set (commonly taking the position of the last visible tab) rather than leaving the selected tab buried in the overflow menu. This is a layout/visual decision on top of, not a replacement for, the tabs widget's real keyboard-operability requirements, which apply regardless of overflow strategy: arrow keys move focus between tabs and wrap at the ends (Left/Right, or Up/Down if vertical), only the active tab is in the page Tab order (roving tabindex), and Space/Enter activates a focused-but-not-yet-active tab if activation isn't automatic on focus."
    when: Any horizontal tab bar or segmented control where the number of tabs can exceed the available width, especially on narrower viewports.
defining:
  - reflow-2d-scroll-exception
  - table-responsive-alternatives
  - horizontal-scroll-container-risks
  - carousel-pause-and-keyboard-control
  - carousel-partial-visibility-affordance
  - tab-overflow-more-menu
---

