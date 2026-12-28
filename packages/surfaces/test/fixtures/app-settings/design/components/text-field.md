---
id: text-field
aliases: [input, text input]
variants: [default]
states: [clean, dirty, saving, failed, focus-visible, disabled]
tokens:
  [
    color.foreground,
    color.muted,
    color.border,
    color.action,
    color.focus,
    color.danger,
    text.body,
    text.help,
    space.tight,
    space.control-block,
    space.control-inline,
    radius.control,
    line.border,
    line.focus-width,
    line.focus-offset,
  ]
contracts: [explicit-save-field]
---

## Use it for

A setting typed as text that other people see or that is costly to undo, such as the workspace name or its web address. It is saved with the save bar, and shows a changed marker while it differs from the saved value.

## Do not use it for

A preference that should apply at once; use a switch. Searching the settings; use the search field.
