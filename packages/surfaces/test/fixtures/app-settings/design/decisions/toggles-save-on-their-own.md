---
id: toggles-save-on-their-own
date: 2026-12-03
decision: Switches save the moment they are flipped; only text fields use the save bar.
reasonType: requirement
considered:
  - option: one save bar for the whole page
    whyLost: A preference that is cheap to flip back would wait on a bar meant for changes other people see, and a forgotten bar would lose both.
files: [design/components/switch.md, design/components/save-bar.md]
---

A switch is cheap to flip back, while a name other people see is not, so the name gets an explicit save.
