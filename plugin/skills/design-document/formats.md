# Component entries, interface contracts and user flows

What each file must hold. The `validate-design` and `check` tools read them strictly, so later screens can be
built from them and checked against them: a file that breaks its format stops the whole check.

In all three, the file starts with front matter between two `---` lines, and `id` is the file's name without
`.md`. An id is lower-case words joined by hyphens. Front matter takes only the fields listed here; anything else
you want to say goes in the prose.

## A component's sample

`design/components/<id>.html` shows the component itself. It is a small page of its own, listed under Components on
the review page and, once kept, drawn on the brand kit page. Its `<title>` is the component's name as a person says
it.

- It links the system's CSS (`../css/index.css`, or the project's own stylesheet while `design/tokens/` doesn't
  exist) and uses its variables; its own style and script are in the file. With no stylesheet a page can link, it
  holds the values it uses, by the project's names. In a framework project it is a copy: the real one is seen on the
  dev server. Addresses are relative to `design/components/`.
- The markup is there without the script, which only makes it work: the small pictures and the brand kit page run
  none. A piece a script builds gets a sample of its finished markup.
- A state that needs a pointer or a key is also drawn still (an attribute such as `data-state="pointed-at"` that
  the styles answer), with its name in words beside it: resting, pointed at, focused, pressed, off, loading, wrong,
  empty, only those it has.
- Mark its outer element and the parts worth choosing between with `data-swash-id`.
- `<html data-swash-mockup="Day tiles">` says it is a mockup, not yet kept: `check` reads it as it reads code and
  reports a value outside the system, and the brand kit page leaves it out. The value names the idea it tries, as
  your message names it, so the person finds it among its other ways; left empty, it is called the first version.

## A component entry

Written so the next person can find the piece, use it right and know what not to change, instead of making a second
one. It holds what the code and the sample don't already show, and no more: for a small piece, a line under each
heading can be enough. A new use of a piece updates its entry; its sample changes only when it looks or behaves
differently.

| Field       | What it is for                                                                                                                    |
| ----------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `id`        | the component's name                                                                                                              |
| `aliases`   | optional: other words people use for it, so a search by those words finds it                                                      |
| `code`      | the project file that holds it, once it exists                                                                                    |
| `export`    | the name that file exports it by                                                                                                  |
| `variants`  | optional: its variants, each an id                                                                                                |
| `states`    | its states, each an id, interaction states such as `focus-visible` included; describe each in the prose or in a contract it names |
| `tokens`    | the tokens it uses, by path; `color.action.*` stands for every token under that path                                              |
| `contracts` | the ids of the interface contracts it follows                                                                                     |
| `source`    | optional: `observed` when the entry was read from code, `inferred` when you worked it out                                         |
| `from`      | optional: where an entry brought in from elsewhere came from                                                                      |

Only `id` is required to pass. Leave a field out rather than guess: the `context` tool then names the gap. The
prose has two sections the `context` tool answers from, `Use it for` and `Do not use it for`.

An example, `design/components/text-field.md`:

```markdown
---
id: text-field
aliases: [input, text input]
states: [clean, dirty, saving, failed, focus-visible]
tokens: [color.foreground, color.border, color.danger, text.body]
contracts: [explicit-save-field]
---

## Use it for

A setting typed as text that other people see, such as the workspace name. It is saved with the save bar.
With keyboard focus (focus-visible) it shows an outline, and the person can type.

## Do not use it for

A preference that applies at once; use a switch.
```

## An interface contract

How something behaves, written once for every screen that shares the behavior. The front matter holds only `id`.
Four sections are required, each with something in it:

- `States`: a table with exactly these columns in this order: State, Trigger, Shows, Actions, Exit. One row per
  state, and no empty cell; write "none" where there is nothing to do.
- `Keyboard and focus`: the keys that work, and where focus goes when something opens, closes or disappears.
- `Announcements`: what a screen reader hears and when, in the exact words.
- `Failure and recovery`: what can fail, what is kept, and how the person tries again.

An example, `design/contracts/explicit-save-field.md`:

```markdown
---
id: explicit-save-field
---

## States

| State  | Trigger             | Shows                               | Actions      | Exit                            |
| ------ | ------------------- | ----------------------------------- | ------------ | ------------------------------- |
| clean  | the page loads      | the saved value                     | edit         | dirty, on any edit              |
| dirty  | the value differs   | a changed marker and the save bar   | Save, Cancel | saving on Save, clean on Cancel |
| saving | Save                | the draft, and "Saving…" in the bar | none         | clean, or failed when refused   |
| failed | the save is refused | the draft and the reason under it   | Save, Cancel | saving on Save, clean on Cancel |

## Keyboard and focus

Enter in the field saves. When the save bar goes away, focus returns to the field.

## Announcements

"Workspace name saved" once a save succeeds; the reason once it is refused.

## Failure and recovery

A refused save keeps the draft, says why under the field, and leaves Save there to try again.
```

## A user flow

One task a person does from start to finish. The front matter holds `id`, and the ids of the `components` and
`contracts` the flow uses, each of which must already have its file. Three sections are required, each with
something in it:

- `Goal`: what the person wants, in their terms.
- `Steps`: a numbered list (`1.`, `2.`) of what they do and what they see.
- `Failure paths`: what can go wrong, at which step, and how they recover.

An example, `design/flows/rename-workspace.md`:

```markdown
---
id: rename-workspace
components: [text-field]
contracts: [explicit-save-field]
---

## Goal

Change the workspace's name, and be sure the new name is saved.

## Steps

1. Open Settings; the workspace name comes first.
2. Edit the name; the save bar shows "Unsaved changes".
3. Press Save; "Workspace name saved" is announced.

## Failure paths

At step 3 the name may be taken: the draft stays, the reason shows under the field, and Save tries again.
```
