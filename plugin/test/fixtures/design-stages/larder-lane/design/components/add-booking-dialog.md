---
id: add-booking-dialog
aliases: [add booking, walk-in, new reservation]
code: src/pages/TonightPage.tsx
variants: [default]
states: [open, invalid, closed]
contracts: [add-in-panel]
---

## Use it for

Taking a walk-in or a phoned booking for tonight without leaving the list: name, party size, time, phone and an
allergy or note, in one column (`form-layout`, single column), with "It appears on tonight's list at once." beside
Save (`form-layout`, say what happens next). Built on the library's `Dialog` and `Input`. Opened from "Add booking"
in the header and from the empty list.

## Do not use it for

Changing an existing booking, or a booking for another night: neither is in this version.
