---
id: status-applies-at-once
---

## States

| State   | Trigger             | Shows                                              | Actions                | Exit                                     |
| ------- | ------------------- | -------------------------------------------------- | ---------------------- | ---------------------------------------- |
| booked  | the booking is made | "Booked" in muted text                             | Arrived, Seat, No-show | arrived, seated or no-show on its button |
| arrived | Arrived             | "Arrived" in the success colour, bold              | Seat                   | seated on Seat                           |
| seated  | Seat                | "Seated" in the success colour, bold               | none                   | left, when the table is cleared (later)  |
| no-show | No-show             | "No-show"; its covers leave the half hours it held | none                   | none in this version                     |

## Keyboard and focus

Tab reaches each row's button, then, when the row is selected, its actions. Enter or Space on a row selects it and
discloses its actions; again closes them. After a status button, focus stays on that button (disabled once it no
longer applies), so the next row is one Tab away.

## Announcements

The row's button names the booking ("19:15 Okafor, party of 4, Booked"). The Arrived button's name is "Mark
Okafor arrived". The new status is read as the row's text changes inside the list's polite live region.

## Failure and recovery

In this version the status changes on the page only, so nothing can fail. Open question: when the status is
saved to the restaurant's book, what the host sees if the save fails, and whether No-show can be undone.
