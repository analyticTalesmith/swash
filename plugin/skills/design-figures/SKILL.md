---
name: design-figures
description: Use when a design shows a figure (a chart, a table of numbers, a key figure with its change, or a diagram such as a flowchart or an architecture map) at the layout or direction stage. Do not use it to choose the page's structure or style.
---

# Figures

**The goal:** a figure whose point a reader can state from the figure and its key alone, drawn honestly from
real data, in the direction's style.

**Think before the look:** read the [design-thinking core](../design-start/thinking.md) first. A figure is one
beat: its point is the core's answer to what it must get across, and its loudest mark is the focal point.

## Plan

- Write the point first, as the core's first question asks: in one sentence, what the reader should take away or do, and the decision it supports. Where the medium allows, make that sentence the figure's headline.
- Read the data before choosing a form: what one row is, the units, the period and what a blank means. If a form needs a field the data lacks, ask for it or choose a form the data supports.
- Choose the form from the reader's question and the data that exists. When values must be compared, prefer length and position to area or angle, and show the spread where an average would hide it. Give an unfamiliar form a short note on how to read it. A table, a labelled number or a sentence counts as a figure. Offer a main form, one alternative and a plain table beside it.
- Never draw a quantity you do not have. Invented data is sample content, marked as the [artifact format](../design-start/artifacts.md) describes, and a chart drawn from it says "Illustrative data".
- At the layout stage, show the figure as a labelled box naming its form and what it shows; stop here.

For a figure drawn as an SVG, write the reader's question as well as the point, and look at it as the `pictures` entry
(read with the `knowledge-get` tool) says: `node "${CLAUDE_PLUGIN_ROOT}/scripts/look.mjs" <figure.svg> --size <label>=<w>x<h>`
at each size it is shown, asking what a stranger would call it, and show a fresh reader the picture alone to see
whether they say your sentence.

## Build

- Build the real figure in the direction's style, from the real data. Use a plain draft only when a transform or a checkable reference needs one.
- Let the headline claim only what the data shows; a change over time is not a cause.
- Make the loudest mark carry the point: the headline and the most prominent mark show the same finding. Mark a highlighted item with a note or a key entry, not only a bolder fill, and never leave the caption as the only explanation.
- Label directly and keep numbers short: values and series names on or beside their marks, each number in its shortest clear form, units and periods next to the values.
- Tell the reader how to read the figure in the sentence before it: what the axes are and what each colour means. Put a unit key beside the title for any count drawn as icons or shapes, such as '● = 10 eggs a year'.
- Never let colour carry meaning alone: give every colour difference a label, shape, pattern or icon as well. Every key entry has a visible matching mark, every mark style has an entry, and no two entries look alike. Standard shapes need no key.
- Put a short source line right under the figure: the source, its date and a link to the data. Flag limits, estimates or revisions in a short note beside it.
- Restyle without changing meaning: the aesthetic changes type, ink, paper and how marks are drawn, never order, scale, baseline or which mark stands for which field. Use a motif for data only when it shows the quantity honestly, and keep worn-ink or texture effects off any fill that carries a value.
- Place the figure for how the medium is read, as the medium's "How to make it" section says: in a talk it appears as it is spoken about; read alone it gets a real region and its context.

## Diagrams

- Choose the frame first: a tall column (a phone, a web column), a wide row (a slide, a document page), a single printed page, a square or a radial layout. The frame sets the direction of flow; do not assume it starts at the top left.
- Cluster related steps. Where a path splits and rejoins, bring the branches back together before the next step, and merge edges from siblings into one point before they reach the shared node.
- Route edges at right angles, never mixing in diagonals. Where crossings cannot be avoided, draw a hop. Attach each label beside its edge, and never let a label and an edge overlap.
- A lone edge meets the middle of its node's side; several edges may share a side.
- Give layer bands in an architecture diagram the same height.
- Use standard shapes for their standard meaning (start and end, step, decision) with no key; add a key only for shapes of your own. Outline decisions so they read at a glance.
- Empty space in a diagram is not a fault; a clean, compact shape is better than one stretched to fill the frame.

## Check

- Render the figure at its delivery size on every canvas, in the frame it is meant for. Fix clipped labels and titles, text over marks, numbers crowding their captions and rows of figures that do not line up, then render again.
- Check every shown value against the data, and give the figure a companion table or a text version.
- Read it with only the figure and its key: can you state the comparison, and does every key entry match a mark and every mark an entry? Any mismatch fails the figure. Do not score it.
- A figure drawn as SVG can be tagged so the checks read it (every key entry matches a mark, labels do not collide, no connector crosses a box, the values match the data): [Tagging an SVG figure](../design-explainer/figures.md). A figure that is the whole image is the [explainer image](../design-explainer/SKILL.md) stage.
- Check text contrast [rule: text-contrast-minimum] and mark contrast against the ground [rule: non-text-contrast-minimum]; the `contrast` tool gives the nearest passing colour for a pair that fails, and the `color-vision` tool shows whether the series still differ for colour-blind readers.

If no person is there to answer, follow "When no person is there to answer" in the [start skill](../design-start/SKILL.md).

When the request started this stage as part of a run, go back to the plan in "Run the request" in the [start skill](../design-start/SKILL.md) when you finish.

If a tool this skill names is not offered, follow "The tools" in the [start skill](../design-start/SKILL.md).
