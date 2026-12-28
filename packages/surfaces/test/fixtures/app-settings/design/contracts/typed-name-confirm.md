---
id: typed-name-confirm
---

## States

| State         | Trigger                                                            | Shows                                                                                | Actions                                | Exit                                                                                          |
| ------------- | ------------------------------------------------------------------ | ------------------------------------------------------------------------------------ | -------------------------------------- | --------------------------------------------------------------------------------------------- |
| default       | page loads or Cancel                                               | the action button and the warning "These cannot be undone."                          | open either action                     | confirming when opened                                                                        |
| confirming    | an action opens or the entry differs from the saved workspace name | the name to type, an empty or mismatched field, Cancel and the disabled final button | type or Cancel                         | matching on an exact match; default on Cancel                                                 |
| matching      | the entry exactly matches the saved workspace name                 | the entered name, Cancel and the enabled final button                                | edit, Cancel or press the final button | confirming if the entry changes; default on Cancel; final action has no effect in this sample |
| focus-visible | keyboard focus reaches a control                                   | a visible focus indicator                                                            | use the focused control                | focus moves elsewhere                                                                         |

## Keyboard and focus

Tab reaches the action button. Enter or Space opens it and focus moves to the name field. Tab moves through Cancel and, when enabled, the final button. Enter or Space activates a focused button. Cancel clears the entry, closes the confirmation and returns focus to its action button. The confirmation is inline, not a dialog; Escape and Enter in the field have no special action.

## Announcements

On focus, the field's label is "Type Northwind Studio to confirm" when the saved name is Northwind Studio; the name changes with the saved workspace name. Buttons announce their visible names, except the opening buttons announce "Remove every member" and "Delete workspace". The final button announces its disabled state until the entry matches. No live announcement is made on typing, opening or cancelling.

## Failure and recovery

A mismatch keeps the typed entry and leaves the final button disabled; edit it to match or choose Cancel. The sample has no operation behind either final button, so it has no loading, refusal, success or failure state, message, or retry. The result, failure words, recovery and focus after a real operation remain open for the person to decide.
