---
id: layout-everyone-and-you
date: 2026-12-03
decision: The settings screen follows layout B, everyone and you side by side, with the save bar inside the workspace panel and the danger zone across the full width below.
reasonType: preference
considered:
  - option: layout A, groups with side headings and a save bar stuck to the bottom of the screen
    whyLost: The bar floats over the switches as the admin scrolls, so it can read as saving them too, which the decision toggles-save-on-their-own rules out; the side headings also leave the wide screen's extra room to repeated labels.
  - option: layout C, rows with current values and a preview of what members see
    whyLost: The preview card is a new component the system does not have, and the row-then-edit step adds a click to the one task the flow documents, renaming the workspace.
files: [design/work/layout-everyone-and-you/manifest.json]
---

This choice was made by the agent standing in for the person on 2026-12-03, at the person's request ("Go the agents route for now to automate this"), and is for the person to review.

The brief's job is that the admin's changes are saved and no one on the team is surprised. Layout B puts the difference in reach first: the two panels are labelled "Everyone sees this" and "Only you see this", so before touching a control the admin sees who it will affect. Its save bar sits inside the workspace panel, under the only two fields it saves, so it cannot be mistaken for saving the switches, in line with toggles-save-on-their-own. The danger zone stays apart, at the end and full width, as the danger-zone entry asks. On a phone the panels stack with the workspace first, which is the order of the rename-workspace flow.
