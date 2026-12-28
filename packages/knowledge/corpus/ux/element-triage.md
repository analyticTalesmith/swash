---
id: element-triage
name: Element Triage & Information Economy
summary: "Sorting every element of a screen into one that earns its place and one that is random: it informs, serves a task, or carries the brief's visual perspective on purpose."
scope: pattern
appliesTo:
  - triage
  - decoration
  - ornament
  - random
  - clutter
  - noise
  - information economy
  - redundant
  - duplicate
  - badge
  - stat
  - icon
  - subtraction
  - screen planning
requirements:
  - id: triage-buckets
    rule: "After the first build, sort each element into one of three buckets. Informs: it tells the reader something they need (status, summary, orientation, a number). Serves: it lets the reader do something (a control, a link, a field, a state change). Expresses: it carries the brief's visual perspective on purpose, such as a motif, texture, type or colour treatment that follows the chosen aesthetic. An element in no bucket is random: remove it. An element in one bucket that does the job of another is moved or merged. Do the pass once at the screen level and once per card or row."
    when: The subtraction pass after building a screen, and when a screen feels busy without being clear.
  - id: ornament-needs-a-source
    rule: "A decorative or expressive element must trace to a named part of the brief (the blend's aesthetics, a brand motif, the register) and recur by a rule: the same treatment on every element of the same kind, not on a few. Decoration that appears once, sits in a place with no relation to the content, or could be moved to another screen unchanged is random. Expression is not removed by this rule; an expressive design keeps its decoration when each piece is traceable and systematic."
    when: Adding or reviewing an icon, badge, gradient, texture, illustration, glow, divider or accent.
  - id: say-it-once
    rule: State each fact once per screen at the size its priority deserves. Do not repeat a count in a header, a badge and a caption; do not show a value as a number, a bar and a label together unless each reader task needs one; do not add a stat tile that restates a list shown below it. A card or row shows only the facts that the reader's next decision needs; the rest is disclosed on request. Empty space left by removing a duplicate stays empty.
    when: Summaries, stat tiles, badges, cards and rows.
defining:
  - triage-buckets
  - ornament-needs-a-source
  - say-it-once
fitsPages:
  - app
  - dashboard
  - docs
  - landing
  - form
---

## About

Plus the information economy of a screen: each fact is said once, at the right size, and decoration traces to a named source. Extends the value test.
