---
id: danger-zone
code: settings.html
aliases: [delete workspace, remove every member]
variants: [default]
states: [default, confirming, matching, focus-visible, disabled]
tokens:
  [
    color.danger,
    color.on-danger,
    color.focus,
    color.foreground,
    text.heading,
    text.body,
    space.group,
    space.control-block,
    space.control-inline,
    radius.control,
    line.focus-width,
    line.focus-offset,
  ]
contracts: [typed-name-confirm]
---

## Use it for

The actions that cannot be undone, such as deleting the workspace or removing every member. It sits apart at the bottom of the page with a red edge and its own heading. Both actions ask the person to type the saved workspace name; the final button stays off until it matches exactly. The settings-page guidance's destructive-quarantine requirement keeps destructive actions apart and asks for a typed name.

## Do not use it for

Removing one member or one task, which can be undone; use a plain button with an undo message.
