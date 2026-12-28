---
id: explicit-save-field
---

## States

| State  | Trigger                                 | Shows                                                                               | Actions                   | Exit                                                            |
| ------ | --------------------------------------- | ----------------------------------------------------------------------------------- | ------------------------- | --------------------------------------------------------------- |
| clean  | the page loads, a save succeeds, Cancel | the saved value; no save bar                                                        | edit the field            | dirty, on any edit                                              |
| dirty  | the value differs from the saved one    | a changed marker by the label, and the save bar with "Unsaved changes"              | Save, Cancel              | saving on Save, clean on Cancel or when the value is typed back |
| saving | Save, or Enter in the field             | the draft, and "Saving…" in the bar; Save cannot be pressed again                   | none                      | clean when it succeeds, failed when it is refused               |
| failed | the save is refused or does not arrive  | the draft, the reason under the field in the danger colour, and the bar still shown | Save to try again, Cancel | saving on Save, clean on Cancel                                 |

## Keyboard and focus

Tab reaches the field, then Save, then Cancel, in that order, on every width. Enter in the field saves. Cancel brings back the saved value and returns focus to the field. When a save succeeds and the bar goes away, focus returns to the field that was saved, never to the top of the page. A refused save moves focus to the first field with a reason.

## Announcements

"Workspace name saved" once a save succeeds. The reason, such as "That name is taken", once a save is refused; it is tied to the field so it is read again on focus. The changed marker has the text name "changed". Nothing is announced on each keystroke.

## Failure and recovery

A refused or lost save keeps the draft in the field, says why under it, and leaves the bar shown so Save tries again. Leaving the page with unsaved changes asks whether to discard them. Cancel always brings back the last saved value.
