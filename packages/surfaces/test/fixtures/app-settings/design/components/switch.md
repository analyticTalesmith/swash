---
id: switch
aliases: [toggle]
variants: [default]
states: [off, on, focus-visible, disabled, failed]
tokens:
  [
    color.action,
    color.focus,
    color.border,
    color.muted,
    color.danger,
    text.body,
    text.help,
    line.focus-width,
    line.focus-offset,
  ]
---

## Use it for

A personal preference that applies the moment it is flipped and is as cheap to flip back, such as compact display or email digests. It saves on its own; it never joins the save bar because the preference is easy to change back.

If saving fails, it flips back to the saved value and says so beside it, with a way to try again.

## Do not use it for

A change other people see, or one that is hard to undo, such as the workspace name; use a text field with the save bar. A choice among more than two options; use a select.
