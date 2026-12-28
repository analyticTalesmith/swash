---
id: seat-a-walk-in
components: [capacity-bar, add-booking-dialog, booking-row]
contracts: [add-in-panel, status-applies-at-once]
---

## Goal

A couple walks in at 19:10; the host says yes or no from how full the next half hours are, and if yes, has them on
tonight's list and seated within a minute.

## Steps

1. Read the sentence at the top of the list and the 19:00 and 19:30 bars: 19:30 is over, 19:00 is at 37 of 40.
2. Press Add booking; the panel opens with Name focused.
3. Type "Walk-in", set the party to 2 and the time to 19:15, and Save.
4. The panel closes, the booking appears under 19:00 with "Next", and the 19:00 and 19:30 bars rise by two.
5. Select the new row and press Seat; its status reads "Seated".

## Failure paths

At step 1 the next half hours may all be over: the host says no, and nothing is added. At step 3 Save with no
name keeps the panel open with the name error. At step 5, choosing No-show by mistake has no undo in this version
(open question in `status-applies-at-once`).
