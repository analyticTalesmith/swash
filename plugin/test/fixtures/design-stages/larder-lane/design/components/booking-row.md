---
id: booking-row
aliases: [booking, reservation row, guest row]
code: src/pages/TonightPage.tsx
variants: [default, next, selected]
states: [booked, arrived, seated, left, no-show, expanded, focus-visible]
contracts: [status-applies-at-once]
---

## Use it for

One booking in tonight's list, under the half hour it arrives in: the time, the guest's name, the party size, the
table (or "No table yet"), the status in words, and any allergy or dietary note in words on its own tint, labelled
"Allergy" or "Dietary" (hospitality protects allergens: marked by text, not only by colour). A booking due in the
next 45 minutes carries a "Next" badge. The whole row is one button: pressing it selects the booking. From a tablet up
the selected booking's detail and actions show in the panel beside the list; below that width the row expands in
place with the phone number and the actions, as `responsive-table-to-cards` asks of a collapsed row
("disclosure is a visible control, not a hidden gesture"). The selected row keeps a raised background while its
detail shows (`list-detail-layout`, persistent selection).

## Do not use it for

A list of bookings to compare across columns on another night (a table fits that, and other nights are later in
`design/product.md`), or a guest's history. Do not put the actions in the row itself: the row is the button that
discloses them, and a second button inside it would nest controls.
