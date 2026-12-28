---
id: rename-workspace
components: [settings-group, text-field, save-bar]
contracts: [explicit-save-field]
---

## Goal

Change the workspace's public name, which every member and every invite shows, and be sure the new name is saved.

## Steps

1. Open Settings; the General group is first, with the workspace name.
2. Edit the name; a changed marker appears by the label and the save bar shows "Unsaved changes".
3. Press Save, or Enter in the field; the bar says "Saving…".
4. The bar goes away, focus stays on the field, and "Workspace name saved" is announced.

## Failure paths

At step 3 the name may be refused, for example because another workspace has it: the draft stays, the reason shows under the field, and Save tries again. If the connection drops, the same happens with "Couldn't save the workspace name". At any step Cancel brings back the saved name. Leaving Settings with the name changed asks whether to discard it.
