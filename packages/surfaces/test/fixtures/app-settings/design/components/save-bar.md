---
id: save-bar
aliases: [unsaved changes bar]
variants: [default]
states: [hidden, shown, saving, failed]
tokens:
  [
    color.surface,
    color.border,
    color.action,
    color.on-action,
    color.focus,
    color.danger,
    text.body,
    space.row,
    space.control-block,
    space.control-inline,
    space.save-actions,
    radius.control,
    line.focus-width,
    line.focus-offset,
  ]
contracts: [explicit-save-field]
---

Save uses `color.action` for its fill and `color.on-action` for its label. The focus outline uses `color.focus`, `line.focus-width` and `line.focus-offset`.

## Use it for

Saving or cancelling the changes to text fields in one group. It appears while a field differs from its saved value, says "Unsaved changes", and holds Save and Cancel.

## Do not use it for

Switches, which save on their own. Confirming a delete; use the danger zone's typed-name confirm.
