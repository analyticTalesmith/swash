# Artifacts and goal trees

The format the stage skills write their pages in, so the `validate-design` and `check` tools, the board and the
next stage can read them. The skills link here where they say "as the artifact format says".

## An artifact

A folder `design/work/<id>/` with a self-contained `index.html` (styles, fonts and images inline or in the same
folder; no network requests) and a `manifest.json`:

| Field       | Value                                         | Meaning                                                  |
| ----------- | --------------------------------------------- | -------------------------------------------------------- |
| `id`        | the folder name                               |                                                          |
| `stage`     | `brand-kit`, `layout`, `direction` or `build` | the stage that made it                                   |
| `medium`    | a medium id                                   | from the library                                         |
| `canvas`    | the name of one of the medium's canvases      | such as `phone`; read them with the `knowledge-get` tool |
| `register`  | a register id, optional                       | the register it serves                                   |
| `aesthetic` | an aesthetic id, optional                     | for a direction                                          |
| `lens`      | a lens id, optional                           | when one is applied                                      |
| `seed`      | a whole number, optional                      | the seed of the draw or generator it came from           |
| `strength`  | `restrained`, `full` or `with-secondary`      | for a direction of an aesthetic already chosen, optional |
| `decision`  | a decision note's id, optional                | added once the person chooses it                         |
| `part`      | for a variation of one part of a page         | see the [revise skill](../design-revise/SKILL.md)        |

A `video` also holds `plan.json`, its story, beats, frames and moves, as the [video skill](../design-video/SKILL.md) says.

No other keys. Every id must exist: in the library for the medium, register, aesthetic and lens, and in
`design/decisions/` for the decision. The design-folder tools also need `design/swash.json` (`{}` is enough), written as the [start skill](SKILL.md) says.

`strength` says how far a direction takes an aesthetic the person already chose: `restrained` keeps it to a few
strong moves, `full` lets it lead everywhere the product allows, and `with-secondary` blends a second aesthetic
in (name it, and where it shows, in the page's prose and the decision note). A drawn direction has a `seed`
instead.

## The option's label

A layout or direction page opens with its option's name as a large label, the first thing on the page, such as
"A · One at a time": a letter for naming it in a reply and a few words for what sets it apart. Mark the element
`data-swash-id="option-label"` and keep only the label inside it (a line about the option goes after it, not
in it): the board heads the option with that element's whole text, and the label in the message that presents
the options matches it. It belongs to the comparison, not the design, so keep it plain and outside the
design's own header.

## Several states in one layout

A layout that has to show more than one state (the normal case, a failure, a first run with nothing yet, an empty
list) shows each one, since structure that works when everything is present often fails in the others. Two
ways:

- **One page, the states one after another,** each under its own small heading. Every `data-swash-id` stays
  unique in the page, so prefix the ids of each state after the first with its name (`failed-task-list`,
  `empty-task-list`). Use this when the states share most of the page and the point is to compare them.
- **One artifact per state,** each its own folder (`tasks-empty/`) with its own manifest and the same ids as the
  normal case. Use this when a state changes the page's structure, or when each state needs its own feedback and
  checks at every canvas.

## Marks on elements

- `data-swash-id="<id>"` names an element that matters, unique in the page. Feedback and checks target it.
- `data-swash-component="<id>"` names the component entry an element shows, once that entry exists.
- `data-swash-tokens="<path> <path>"` lists the token paths an element uses, once those tokens exist.

## Pictures still to come

A picture the person has not supplied is a placeholder, never a drawing standing in for it:

- an element with `data-swash-placeholder="<kind>"`: `photo`, `illustration`, `product-shot`, `screenshot`,
  `logo`, `avatar` or `video`, and in a layout also `icon` or `chart`;
- it keeps the picture's aspect ratio at every width, set in CSS;
- it shows one line saying what the picture should be and do, with its ratio, inside the box and as its
  accessible name;
- in a layout it is a grey box with two diagonals; in a direction its fill, edge and corners follow the aesthetic.

In a direction, icons, charts drawn from the data, rules, borders, background patterns and interface pieces built
in markup are made for real, not left as placeholders.

## Content still to come

Text the design invents (a figure, a quote, a name) carries `data-swash-sample="figure"`, `"quote"` or `"name"`
and `data-swash-needs="<what the real content is and where it comes from>"`. It is set as the real text would be.
A chart drawn from invented data says "Illustrative data". Real content from the brief is never marked.

## A decision note

`design/decisions/<id>.md`: front matter, then the reason in prose. The `validate-design` tool checks it.

```markdown
---
id: pick-one-at-a-time
date: 2026-12-20
decision: The task list shows one task at a time.
reasonType: preference
considered:
  - option: B · All at once
    whyLost: The person found the full list overwhelming on a phone.
files: [design/work/one-at-a-time/manifest.json]
supersedes: pick-all-at-once
---

Why this choice, in the person's terms, and what stays open.
```

| Field        | Value                                     | Meaning                                                                                                                                                                                                                                                   |
| ------------ | ----------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `id`         | the file name                             |                                                                                                                                                                                                                                                           |
| `date`       | `YYYY-MM-DD`                              | when it was decided                                                                                                                                                                                                                                       |
| `decision`   | one sentence                              | what was decided                                                                                                                                                                                                                                          |
| `reasonType` | `requirement`, `evidence` or `preference` | what the reason rests on                                                                                                                                                                                                                                  |
| `considered` | a list of `option` and `whyLost`          | each option not taken, under its label, and why it lost; `[]` when there was none                                                                                                                                                                         |
| `files`      | a list of project paths                   | the files the decision changed or marks; `[]` when none                                                                                                                                                                                                   |
| `supersedes` | a decision note's id, optional            | the earlier note this one replaces, which must exist, no other note may replace, and must not lead back to this note; that note stays as it was, and the board shows it as replaced with a link to this one, and an option it chose as chosen by this one |

No other keys, and the prose after the front matter is required.

A person can change their mind, so build from the decision that stands: one marked replaced (`replacedBy` in the
`context` answer, or named by a newer note's `supersedes`) only records what they moved away from.

## design/reasons.md

The reason for each choice a design makes, written before the page. The `validate-design` tool and `apply` read
its front matter, so start the file with it even when there is nothing to list yet:

```markdown
---
id: reasons
defaults:
  - rule: gradient-text
    source: brand
    reason: The wordmark is a gradient, so the headline carries it.
---

The system level and why. Each choice (the aesthetic and how far it goes, the palette, the type, the layout)
with its reason, from the brand first, then the aesthetic, then the sector or the brief.
```

`defaults` lists each named default the design keeps, with its `source` (`brand`, `aesthetic`, `sector` or
`brief`) and its reason; write `defaults: []` when it keeps none. Everything else goes in the prose.

## The goal tree

`design/work/<id>/tree.yaml` beside a layout's manifest, carried unchanged into the directions styled from it. The
file is the root node; its `id` is the artifact's id. Each node has:

| Field        | Value                                            | Meaning                                                                     |
| ------------ | ------------------------------------------------ | --------------------------------------------------------------------------- |
| `id`         | an id                                            | the `data-swash-id` of the element that carries it                          |
| `goal`       | one sentence                                     | what the node does for the reader                                           |
| `order`      | `ordered` or `unordered`                         | how its children relate; required on a node with children, absent otherwise |
| `children`   | a list of nodes, optional                        | the goals that serve this one                                               |
| `weight`     | `lead`, `support`, `detail` or `frame`, optional | how much it carries; `support` when absent                                  |
| `aside`      | `true`, optional                                 | it comments on its parent rather than being a step or option                |
| `for`        | `new` or `returning`, optional                   | the reader who needs it; both when absent                                   |
| `expression` | `true`, optional                                 | it carries the brand's feel rather than informing                           |
| `form`       | text, optional                                   | how the node is shown: a table, numbered steps, a key figure                |
| `why`        | text, optional                                   | with `form`: why that form suits it                                         |
| `rejected`   | a list of text, optional                         | with `form`: the forms set aside                                            |

No other keys. The tree's order is the reading order on the narrowest canvas. No tool validates `tree.yaml` yet:
keep to this format by hand, since a wrong tree is not caught.
