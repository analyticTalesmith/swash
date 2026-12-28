---
id: screen-value-and-priority
name: Screen Value & Information Priority
summary: "Whole-screen planning rules from the owner's design test: every element must contribute a nameable value, the highest-priority information comes first, and orientation aids such as a table of contents appear only where a page is long enough to need them."
scope: pattern
appliesTo:
  - value
  - subtraction
  - remove
  - clutter
  - information priority
  - hierarchy
  - reading order
  - table of contents
  - on this page
  - in-page navigation
  - screen planning
  - settings
  - long page
  - headline number
  - summary
  - locked
  - home screen
  - resume
  - explainer
  - progress
  - step count
requirements:
  - id: value-test
    rule: "For every element on a screen, name the value it adds: aesthetic or branding, information (summary, orientation, status), accessibility, SEO, ease of use, or condensing. Remove an element that names none. Then check how the element is presented: nothing needs horizontal scroll at 390px, and its place in the reading order matches its priority."
    when: Planning a screen, and the subtraction pass before and after building it.
  - id: info-priority-first
    rule: Put the highest-priority information first in reading order, and first within each row, card and group; secondary detail follows or is disclosed on request. A value shown twice (a number and a bar for the same measure) is shown once or on one line, so the row is not taller than it needs to be.
    when: Rows, cards, summaries and screen headers. On an app's home screen, what the person was in the middle of, such as a continue card or a setup strip, comes first.
  - id: toc-only-when-long
    rule: 'Add an in-page table of contents ("On this page") only when the page is long enough to need orientation: roughly more than two viewport heights at desktop and organised as headed sections, as in documentation and long articles. Do not add one to an app screen or a settings page that fits one or two viewport heights; there it takes space and reads as a decoration copied from long-form documents. When one is present, keep it out of the main reading flow: a sticky list at wide widths, collapsed above the content at narrow widths.'
    when: Any page with an anchor list or section jump links. Where a contents or step list stays pinned beside the content, it lights the entry for what is on screen as the person scrolls. An explainer longer than about ten screens gets section headings and a contents list or progress cue too, and a click-through story shows its step count, such as '3 of 12'.
  - id: headline-number-then-comparison
    rule: "On a screen built around a figure, show the figure first, then one line comparing it or giving its status, such as 'Above typical Wednesday' or '+0.13% above target', then the breakdown, then the actions it leads to."
    when: "App home, detail or summary screens that centre on a balance, total, score or other number."
  - id: locked-items-show-what-unlocks
    rule: "Keep locked or unavailable items visible, faded with a lock or badge and the condition that unlocks them, such as '10 sessions' or 'Pro', rather than hiding them."
    when: "Features, levels, rewards or content that the person cannot use yet."
defining:
  - value-test
  - info-priority-first
  - toc-only-when-long
fitsPages:
  - app
  - dashboard
  - docs
---

## About

Applies when planning or subtracting from any screen.
