---
id: add-in-panel
---

## States

| State   | Trigger                              | Shows                                                   | Actions              | Exit                                                  |
| ------- | ------------------------------------ | ------------------------------------------------------- | -------------------- | ----------------------------------------------------- |
| closed  | the page loads, Save succeeds, Close | the list                                                | Add booking          | open on Add booking                                   |
| open    | Add booking                          | the panel over the list, the Name field focused         | fill in, Save, Close | invalid on Save with no name; closed on Save or Close |
| invalid | Save with no name                    | "Enter a name, or "Walk-in"." under Name; nothing saved | fill in, Save, Close | open on typing; closed on a valid Save or Close       |

## Keyboard and focus

Opening moves focus to Name. Tab goes Name, Party size, Time, Phone, Allergy or note, Save, Close. Enter in any
field saves. Escape closes. On close, focus returns to the button that opened the panel. A refused save moves focus
to Name.

## Announcements

The panel is a dialog named "Add booking" with the description "A walk-in or a phoned booking for tonight". The
name error is tied to the field and read on focus.

## Failure and recovery

Closing the panel drops the draft. Open question: whether a half-typed booking should survive an accidental
Escape at a busy host stand.
