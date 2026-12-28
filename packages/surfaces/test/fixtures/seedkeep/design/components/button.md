---
id: button
aliases: [call to action, reserve]
variants: [primary, secondary]
states: [default, hover, focus-visible, disabled]
tokens:
  [
    color.primary,
    color.primary-hover,
    color.on-primary,
    color.control-border,
    color.ink,
    color.focus,
    radius.control,
    line.focus,
    text.base,
    font.sans,
  ]
---

Primary is filled with `color.primary`; hover uses `color.primary-hover`. Secondary is white with a
`color.control-border` edge. At least 3rem tall. The focus ring is `line.focus` wide, offset from the button.

## Use it for

The one main action on a screen or card (primary), and lesser actions such as changing branch (secondary).

## Do not use it for

Going to another page; use a link.
