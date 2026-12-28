---
name: design-layouts
description: Use to compare structure and reading order. Do not use it to choose a visual style or make styled directions.
---

# Layouts

**The goal:** two or three greybox structures for the same content, each laid out from a goal tree, that let
the person choose how the piece is organised before anything is styled.

**Think before the look:** read the [design-thinking core](../design-start/thinking.md) first. The goal tree is
where its answers become structure: each node is one beat or moment, and the tree's order is the order of reveal.

## Prepare

- Read `design/brand/brief.md` and accepted decisions. Ask the `context` tool by the job when a system exists.
- Read the chosen medium and its canvases with the `knowledge-get` tool, and find the UX guidance for this kind of page or screen with the `knowledge-search` tool (`kind: ux`).
- Answer the [core's questions](../design-start/thinking.md) in a line or two each: what the audience should understand or do, the units, what each can act on and who can't do it the usual way. List the real content and actions needed.

## Plan the goal tree

This draws on the habit of grouping ideas into a pyramid (Minto) and on goal modelling; the wording and marks are ours.

Plan the content as a tree of goals before drawing anything. This works the same for a page, an app screen, a deck, a social image or an infographic.

- Write the root goal: what the whole piece must achieve, from the brief's job and from why the reader arrived and how close they are to deciding.
- Under it, write the goals that serve it, and under each of those the goals that serve them, down to the goal a single element carries. Write each goal as one sentence about what it does for the reader.
- Decide for every parent whether its children are ordered or unordered:
  - **Ordered** children are a story. Read first to last, they must go from a beginning to an end, each one leading to the next. If one could swap places without the story breaking, they are not ordered.
  - **Unordered** children are alternatives within the parent's goal, compared like with like, or peers of the same kind that sit side by side. If one is not of the same kind, it belongs elsewhere. Before giving peers equal weight, ask whether one matters more.
- Number only ordered children, with one numbering system per view. Each ordered child must add something the one before did not.
- Merge a parent that has a single child into it. Let each parent introduce its children so the reader knows what the group is.
- Every node serves all of its ancestors, not only its parent.
- Mark a child that comments on its parent, rather than being one of its steps or alternatives, as an aside (a warning beside the steps).
- Give each node its weight: the lead that carries its parent's point, the supports that serve it, the details that can sit lower or collapse, and the frame (navigation, action bars) outside the story.
- Give every recommendation or claim its evidence as a child, or say in its goal that it is a hypothesis.
- Read every branch from the root down as a chain of "so that" links. If a branch does not tell one coherent story, move the node that breaks it.
- Mark the nodes only a new reader or only a returning reader needs. Make sure a first-time reader is oriented and a returning reader has a short way to what they came back for.
- Mark a node whose goal is to carry the brand's feel rather than inform as expression. Keep those few for a calm or functional brief.
- Cut a node with no goal, merge one whose goal repeats a sibling's, and move one whose goal does not serve its parent. Keep locked content.
- Choose a form for each node from what its children are: a story suits steps, a timeline or a sequence of slides; alternatives suit a list, a table or a set of options. Cards are one form among many, right only for alternatives that deserve equal weight. Note why you chose each form and what you set aside. Ask whether a sentence or a number would do the job instead. Avoid the same form twice in a row; if the repetition is the point, say why in the tree. For a figure, follow the [figures skill](../design-figures/SKILL.md).
- Save the tree as `tree.yaml` in each layout's folder, as the [artifact format](../design-start/artifacts.md) describes. Ask the person about the root goal and any branch you are unsure of before laying it out.

## Explore structure

- Make two or three greybox layout options for the chosen medium's canvases.
- Read the medium's "How to make it" section, where it has one, and follow it.
- Start with the narrow canvas where the medium has one, then adapt outward. On a narrow screen, switch navigation and toolbars to the medium's narrow pattern (a menu, a bottom bar, a sheet) rather than squeezing the wide one. On a wide screen, give the extra room a job, such as related pieces side by side, rather than stretching the narrow stack.
- For an app screen, greybox the states the brief names as well as the ideal one: empty, loading, error and a full real case. Structure that works when everything is present often fails in those. Show them in one page or one artifact per state, as the [artifact format](../design-start/artifacts.md#several-states-in-one-layout) says.
- Lay out the tree: each node is one element or region, children sit inside or under their parent, and ordered children appear in their story order. Emphasis follows weight: a lead gets the most size, space and contrast among its siblings, and nothing outshouts it.
- Give the first screen the key pieces the reader came for, side by side where they fit, with detail below to drill into.
- Use concrete moves that suit the medium, not only safe stacks of sections: a recommended plan marked out among the plans, a strip of key figures, a table that becomes tappable rows on a phone, each opening to the rest, a bar showing how close a limit is.
- Space by relationship: the gap inside a group is smaller than the gap between groups, so each new section reads as new.
- Align every region to the grid so blocks share edges; a column or indent that lines up with nothing reads as a mistake. Full-bleed bands and deliberate off-grid moves are fine when you say why.
- Do not put a box inside another box of the same weight.
- Where a picture may be missing (a card, a hero), lay out the block with the picture and without it.
- When the person gives a layout reference, keep the image or its proportions in front of you; a written description loses the layout.
- Vary what the tree allows: the order of unordered children, which branch leads for which reader, the form a node takes and how much each branch is emphasised. Explain what each option makes easier to find. If an option changes the tree itself, save its own tree and say what changed.
- Use the same content and actions in each option. Use neutral greys and one plain typeface, with no colour. Grey tones may separate the page ground from panels, and type size carries weight.
- Show every picture as a placeholder, as the [artifact format](../design-start/artifacts.md) describes: a grey box that keeps the picture's shape at every width, marked with its kind, with a one-line note of what the picture should show. Do not draw pictures. Show planned icons as small labelled circles, with the label at the smallest type step and no smaller [rule: text-size-relative], and planned charts as labelled boxes naming the chart and what it shows.
- Mark any figure, quote or name you invent as sample content, with a note of what the real one is, as the artifact format describes. Use real content from the brief wherever it exists, and tell the person what you invented.
- Preserve readable line lengths [rule: line-length-maximum] and usable controls [rule: touch-target-minimum].

## Make artifacts

- Give each option a `design/work/<id>/` folder with `index.html` and `manifest.json`.
- Open each page with the option's label, large, as the [artifact format](../design-start/artifacts.md#the-options-label) says: "A · One at a time", "B · All at once". Three greybox pages look alike at a glance, so the label is how the person tells them apart and names the one they want.
- Make each page self-contained with inline or local assets and no network requests.
- Set manifest `id` to the folder name, `stage` to `layout`, and name a known `medium` and one of its canvases.
- Mark the element that carries each node with the node's id as its `data-swash-id`, and other important elements with unique `data-swash-id` values. Mark components and tokens only when their targets exist [rule: artifact-marks-known].
- Render each option at every canvas, at its width and its height, and at widths between them (a fixed canvas, a slide or an image, at exactly its size, where the design check's `fits-the-canvas` reports what scrolls or runs past it), and look at it before showing it: text overlapping text or pictures, a column too narrow for its words that breaks names mid-word (the design check does not catch this), clipped or cut-off text, sideways scrolling, a slide that scrolls, a button label that wraps beside single-line neighbours, content touching the screen edge on a phone, navigation that does not fit its row, a headline that wraps into an awkward shape, figures in a row that do not line up, a design-time control left in the page. Render opened states (a menu, drawer, sheet or dialog) as well as the closed page, and capture the full height of the page. Fix each finding with the smallest change that keeps the design, render again, and look at every flagged spot before calling it a false alarm.
- Before showing an option, critique it against its tree: is any element on the page serving no node, is any node shown twice, is any part more designed than its goal needs, and is any part less designed than it needs, such as text carrying what a figure, table or picture would show better? Do not fill empty space for its own sake. Blur or step back from the render: if the lead does not still stand out, its weight is not shown. Fix what you can and tell the person what remains.
- Run the `validate-design` tool on each option's folder, then check each page as the [build skill](../design-build/SKILL.md) says in "Run it and check it". Resolve findings or tell the person what remains. Describe any view not inspected.

## Choose

- Show the options side by side under their labels, as "Showing options" in the [start skill](../design-start/SKILL.md) says, and use the same labels in your message. Ask which serves the job and why; invite a mix and resolve conflicts with the person.
- Record the choice or mix and reason as a decision note in `design/decisions/`, and add the note's id as `decision` in the chosen layout's manifest.
- Write it in the [decision-note format](../design-start/artifacts.md#a-decision-note), with the reason in prose.
- Never present an agent's preference as the person's approval. Keep rejected artifacts and reasons for later review.
- Token proposals from the `generate` tool remain in `design/work/` until the person accepts them; then use the `apply` tool, as the start skill says.

If no person is there to answer, follow "When no person is there to answer" in the [start skill](../design-start/SKILL.md).

When the request started this stage as part of a run, go back to the plan in "Run the request" in the [start skill](../design-start/SKILL.md) when you finish.

If a tool this skill names is not offered, follow "The tools" in the [start skill](../design-start/SKILL.md).
