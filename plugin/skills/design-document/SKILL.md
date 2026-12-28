---
name: design-document
description: Use when a project's components, their states, how they behave or the tasks people do with them need writing down in design/, before or after building. Do not use it to build a page, choose a direction or propose a brand kit.
---

# Document

Write down how the interface works, so every screen built later behaves the same way. Three kinds of file, written in this order: component entries in `design/components/`, interface contracts in `design/contracts/`, user flows in `design/flows/`. Read [their formats](formats.md) before writing the first one: the checks refuse a file that breaks its format. Write what the person and the code say; never make up a behaviour to fill a gap.

**Think before the look:** read the [design-thinking core](../design-start/thinking.md) first. A flow is a run of moments, and its goal, steps, failure paths, keyboard notes and announcements are where the core's answers on the job, moving through and who can't do it the usual way go.

## Find what exists

- Ask the `context` tool by job for each part you are about to write ("confirm deleting a project", "edit the workspace name"), then by id for the best match. Extend an entry that fits rather than writing a second one.
- Read the code that holds each component, when there is one, for its variants, states and the tokens it uses.
- Find the UX guidance on this kind of page or component (a settings page, a form, a dialog) with the `knowledge-search` tool (`kind: ux`), and read the best entries with the `knowledge-get` tool. Use its requirements that apply, such as how a setting is saved or where a destructive action goes, and name the guidance in the entry's prose.
- Answer the [core's questions](../design-start/thinking.md) for each flow, a line or two each, then list what you do not know: a state no one has decided, a message with no words yet, what happens when a save fails. Ask the person. When no one is there, follow "When no person is there to answer" in the [start skill](../design-start/SKILL.md).

## Component entries

- One entry per component, as `design/components/<id>.md`. Give its code file and export when the code exists, its variants, every state it has, interaction states included, and the tokens it uses.
- Write "Use it for" with the jobs it does and "Do not use it for" with the jobs that look close, and what to use instead.
- When a component has more than one state and a person can act on it, name its interface contract in `contracts`.

## Interface contracts

- One contract per behaviour that several screens share (a field saved with a save bar, a setting that applies at once, a typed-name delete), as `design/contracts/<id>.md`. Several components may name the same contract.
- Give the `States` table every state, loading, refused and failed ones included, not only the happy path.
- Write `Keyboard and focus`: the keys that work, where focus goes when something opens, closes or disappears, and where it returns.
- Write `Announcements`: what a screen reader hears and when, in the exact words.
- Write `Failure and recovery`: what can fail, what stays (a draft is never lost), the words of the message and how the person tries again.

## User flows

- One flow per task a person does from start to finish, as `design/flows/<id>.md`, written after the components and contracts it names exist.
- Write the `Goal` in the person's terms, numbered `Steps` with what they see at each, and `Failure paths` naming the step where each can happen and how the person recovers.
- List the components and contracts the flow uses in its front matter.

## Check

- Run the `validate-design` tool. Fix every problem it names in a component entry, contract or flow before going on.
- Ask the `context` tool by id for each component you wrote, and fill the gaps it reports, or tell the person which remain and why.
- Ask the `context` tool by the job of each flow, and confirm the flow comes back.
- Report what you wrote, what you took from the UX guidance, and every question still open.

When the request started this stage as part of a run, go back to the plan in "Run the request" in the [start skill](../design-start/SKILL.md) when you finish.

If a tool this skill names is not offered, follow "The tools" in the [start skill](../design-start/SKILL.md).
