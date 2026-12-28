---
id: semantic-color
name: Semantic color
summary: Colors that each mean one thing everywhere in a product (success, warning, danger, info, and meanings the product adds such as gain and loss), kept apart from the brand and never used alone.
appliesTo:
  - semantic color
  - status color
  - success
  - warning
  - danger
  - error
  - info
  - toast
  - alert
  - banner
  - form error
  - destructive button
  - confirmation dialog
  - gain and loss
---

A semantic color is a promise: wherever it appears, it means the same thing. People learn that promise within a
few screens and then stop reading. A green check says the save worked; a red line under a field says fix this
before going on. The value of the promise is speed, and it lasts only as long as nothing breaks it. A red used once
as decoration, or a brand that happens to sit next to red, teaches people that red sometimes means nothing, and
the next real error gets a second look it should not need.

## The four core meanings

Most products need four, and each has a color that people already expect:

- **Success:** something finished, was saved or passed. Usually a green.
- **Warning:** something needs attention or could go wrong if left. Usually an amber or a yellow.
- **Danger:** something failed, is invalid, or is about to be destroyed. Usually a red, leaning crimson so it
  reads as alarm rather than as a warm accent.
- **Info:** neutral news or a hint, with no judgment in it. Usually a blue.

Warning and danger can be one color when the product has no real middle ground to show: a small form tool whose
only problem is invalid input has nothing to warn about. That is a choice to record with its reason, so the next
person does not add a second color by accident.

## Named for the meaning

Name the token for what it says, not for how it looks: `color.danger`, never `color.red`. A name by hue invites
reuse for anything red; a name by meaning makes the misuse visible in review ("why is the chart series using
danger?"). Each one gets a description of where it goes: toasts, alerts and banners, inline field errors,
badges, destructive buttons and the dialog that confirms a deletion. Each also needs a color for text and icons
on it, with its contrast checked in both the light and the dark theme.

## Apart from the brand

The brand is chosen for identity, the semantic colors for meaning, and the two collide more often than people
expect. An orange or red brand puts every primary button a few degrees of hue from danger; a green brand sits
on top of success; a blue one on top of info. When they collide, the brand stays and the semantic color moves,
but only within its own family: danger moves toward crimson, not out of red, so it still reads as danger. What
must never happen is the reverse, an error shown in the brand's color because it was the nearest red at hand.

An aesthetic can restyle the semantic colors, lighter, softer or textured to suit the look, but it does not
trade one meaning for another or hand one to the brand.

## Never color alone

Around one man in twelve has some trouble telling red from green, and screens in sunlight, print in black and
white, and quick glances all drop color too. So every state carries a second signal: an icon (a check, a
triangle, a cross), a word ("Saved", "Required"), or a shape. The color makes the state quick to see; the
second signal makes it certain.

## Meanings the product adds

Some products carry a meaning of their own. A budgeting or trading app shows money gained and lost, or values
going up and down. A workflow tool shows "submitted" or "approved". An operations tool ranks severity. Each of
those deserves a named semantic color of its own (`color.gain`, `color.loss`, `color.submitted`), recorded in the
system with its meaning and with how it relates to the four.

A meaning that is already one of the four reuses it rather than adding a near twin. A loss can be the danger red
when nothing else on the screen is an error; on a screen where a failed payment and a falling balance sit side by
side, the two need different colors, or people read the falling balance as a fault.

Culture decides some of these. In several East Asian markets a rising price is shown in red and a falling one in
green, the reverse of the convention elsewhere. Follow the audience the brief names and say so, rather than
assuming one convention is universal.

## When the person wants it otherwise

A brand may want its success in its own teal, or its warning in a color nobody else uses. That is the person's
call. Make it, say in a line what it costs (a signal people must learn instead of one they already know), and
keep the contrast floors and the second signal, which are not negotiable.
