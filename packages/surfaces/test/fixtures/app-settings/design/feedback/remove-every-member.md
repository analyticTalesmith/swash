---
id: remove-every-member
date: 2026-12-03
status: changed
target: { route: /settings.html, selector: .danger-zone }
outsideTarget: The page script shares the open, match and cancel behavior between both confirmation rows and exposes the new review state.
---

## Note

> In Tally's settings, deleting the workspace asks you to type its name, but 'Remove every member' (also permanent) has no confirm step, because design/ only defines one for deleting. Should removing every member confirm too?

> Yes, a typed confirm

> The same typed-name confirm as delete: it cannot be undone and affects the whole team.

## Change

Added a typed workspace-name confirmation to Remove every member, sharing the delete confirmation behavior. Cancel clears the entry and returns focus to the original button. The page script outside the target shares that behavior and provides the confirming-remove review state.
