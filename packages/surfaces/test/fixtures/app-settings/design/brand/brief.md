---
id: brief
name: Tally
registers: [functional, calm]
media: [app]
audience: The admin of a small team's Tally workspace, in the Tally app, on desktop first and also on a phone; they come to Settings now and then, with one change in mind.
job: Change how the workspace works and leave sure what was saved, with no one on the team surprised by the change.
locked:
  - the token files in design/tokens
  - the components settings-group, text-field, switch, save-bar and danger-zone
  - the explicit-save-field contract
  - the rename-workspace flow
  - the decision toggles-save-on-their-own
stack: A self-contained HTML page built only from the sample's own CSS (design/css/index.css), with sizes in rem; no framework yet.
---

# Brief: Tally settings

## Request

The settings screen of Tally, a shared task list for small teams. Audience: a team's admin. Job: change how the workspace works without breaking anything for the rest of the team.

## Challenge

What was asked is the settings screen; it must let an admin change how the workspace works without breaking anything for the team. The system mixes workspace-wide settings everyone sees (the name, the web address, deleting the workspace) with personal preferences (compact display, email digests), so one screen may not serve one job.

The person chose one settings screen: the personal switches sit in their own group, labelled as affecting only the admin. The page is small, so splitting it is not worth it yet.

## Questions and answers

The person accepted every proposed answer below.

- **Purpose.** The admin's changes to the workspace are saved, and no one on the team is surprised by them. They leave sure of what changed, what was saved and what cannot be undone.
- **Audience, place and device.** The workspace admin of a small team, in the Tally app; desktop first, phone as well (the contract already asks for every width). They visit now and then, with a task in mind.
- **One page or two.** One page; personal preferences in their own group, labelled as affecting only you.
- **What exists and must not change.** The tokens, the five components, the `explicit-save-field` contract, the `rename-workspace` flow and the decision `toggles-save-on-their-own` are locked.
- **Content.** Only what `design/` already names: the workspace name and its web address (text fields saved with the save bar); email digests and compact display (switches that save on their own, personal); deleting the workspace and removing every member, each with a typed-name confirm, in the danger zone. No other setting is to be invented.
- **Examples liked or disliked.** None given. Familiar settings screens of team tools are drawn from, not matched.
- **Feel.** Calm rather than bold, functional rather than expressive, plainly formal rather than playful.
- **Stack and hard limits.** No code yet: one self-contained HTML page on the sample's own CSS, sizes in rem, the floor rules met.
- **Who approves; what was tried before.** The person approves. Nothing was tried before beyond the documentation in `design/`.
- **States and devices that matter most.** The text field clean, dirty, saving and failed; a switch whose save fails and flips back; the danger zone confirming, with Delete off until the name matches; at desktop and phone widths.

## Assumptions

- The page shows a workspace name and web address as content; their values are sample content, since `design/` gives none. Why: the screen cannot be shown empty, and no real workspace exists.
- Removing every member asks for the same typed confirm as deleting the workspace: the person answered "Yes, a typed confirm" on 2026-12-03 (see the note `remove-every-member`).
