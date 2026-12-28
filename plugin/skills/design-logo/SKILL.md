---
name: design-logo
description: Use when a person asks for a logo, wordmark, symbol, monogram or brand mark, or for the one they have to be redrawn. Settles what it must say and where it will live, shows three ideas that work in different ways in black on white, refines the one chosen and delivers its set of SVG files (full, short form, one color, on dark) with their rules. Not for placing a logo the person already has, a favicon or app icon set from a finished logo, or the rest of a brand kit.
---

# Logo

**The goal:** a mark that is the person's own, chosen by them from ideas that work in different ways, and delivered as files that hold up small, in one color and on dark, wherever their
letters are opened.

**Why this shape:** the first mark that comes to mind is a stock object beside a typed name, and the second is
a clever drawing with a whole scene in it. Neither is recognized at the size of a tab, and three variations of one are
not a choice. Color and polish make a weak idea look finished, so ideas are judged in black on white
first. The mark has to survive on machines and materials nobody here will see.

**Think before the look:** read the [design-thinking core](../design-start/thinking.md) first. A mark is one unit
with the smallest budget there is, and its idea is the person's call at any stakes.

## Before drawing

Read `design/brand/brief.md` and `design/` when the repo has them, and the `logo` entry with the `knowledge-get`
tool. Settle, asking only what you cannot infer:

- what the mark must say, and to whom;
- the places it will live, and which of them is smallest or roughest (a tab, a stitched label, a stamp, a van);
- the name exactly as it is written, and what the business calls itself in short;
- what the field's marks have in common, from what the person shows you and what you know, saying which is which;
- the brand's type and color when it has them, and the aesthetic when there is one (read it with
  `knowledge-get`): the mark belongs with them, so its letters are chosen to sit with that type.

## Three ideas

They **work in different ways** (the entry's range), so the person chooses a direction rather than a drawing. What
this name, this business and these places offer decides which ways, and you say why. **At least one is as plain as it
can be and still theirs,** so they can see what the cleverness in the others is worth.

- **A logo is a reduction, not an illustration.** When a drawing shows a scene, find the one shape in it that carries
  the rest, and draw that.
- **Plain marks are won by drawing:** proportion, weight, rhythm, spacing, and one decision nobody else would make.
  One needs no story, and "it is ours at any size" is reason enough.
- **A second reading is found, never forced.** Draw the name and the subject large and look at what is already there:
  which letters or shapes share an edge, which counters are nearly something. The first reading comes first. If neither
  the name nor the subject offers one, there isn't one. One picture inside another has to pass on its own: when someone
  who hasn't been told can't name both at the short form's size, drop the hidden one or go back to the plainer mark.
- **The small and rough places decide between ideas,** so each comes with its short form from the start.

Where an idea rests on joining two truths, [finding an idea](../design-start/idea.md) helps; a plain mark needs none
of its steps.

Draw each as SVG, black on white, and judge by looking: read the `pictures` entry, then compare the short forms side
by side with `node "${CLAUDE_PLUGIN_ROOT}/scripts/look.mjs" <a.svg> <b.svg> <c.svg> --size sheet=512x512
--size small=128x32 --size tab=16x16`, and the full marks in a second call at their own shape. 32 and 16 pixels are
**heights**, and the short form is what is judged there. A browser tab and an app icon are square, so when one is among
its places the short form is close to square and is judged inside the 16x16 box; a wide one shrinks to a line there. Ask what a stranger would call each, whether it would be
picked out again from others in its field, and whether it could be taken for a mark they already know; revise until it
holds or drop it.

Show them as "Showing options" in the [start skill](../design-start/SKILL.md) says, each its own
`design/work/<id>/` page (`stage` `direction`, `medium` `logo`, `canvas` `sheet`) with its label, its reason in one
line, the mark large, its short form 32 and 16 pixels high, and in use in two of its real places. Say which you would
take and why, and wait. The person may combine them or send them all back. When they say to go as far as you can and
they will pick, stop here: three drawn ideas and your recommendation, no set.

Refine the chosen one by eye, at large and small: curves that run smoothly, weights that match between shapes and
letters, spacing that looks even rather than measures even, and a simpler drawing for the short form where the full one
closes up. Show what changed.

## Letters as shapes

A logo file holds no live text, since a machine without the font draws another one
[rule: logo-letters-are-shapes]. Letters you draw as paths are shapes already. For a font's letters, keep the
source with its `<text>` in `design/work/`, and write the final file with:

`node "${CLAUDE_PLUGIN_ROOT}/scripts/outline.mjs" <source.svg> --out <design/brand/file.svg> [--fonts <fonts.css>]`

It prints the faces that drew the letters. A face you did not ask for means yours was missing and was silently
replaced. When it says outlines overlap, do as its `note` says. `--fonts` loads a font file the project has. One text element comes out in one color; paint it by attribute or class, since a style rule that names `text` stops applying. Adjust single
letters afterwards in the paths. Name the face and its license to the person: the license has to allow a logo (the
SIL Open Font License does, and Windows' own terms allow logos from its system fonts unless the app used is
licensed for home or study only; read any other).

A line drawn with `stroke` passes the check, but a sign or vinyl cutter and an embroiderer follow outlines, not stroke
widths: draw the set's marks as filled shapes.

## The set

In `design/brand/`, each with a `viewBox` cut close to the mark:

- `logo.svg`, the full mark. The brand guidelines draw it in a single color from its shape, so where one part sits
  inside another, cut the inner shape out rather than painting it white.
- `logo-symbol.svg`, the short form for small places.
- `logo-one-color.svg` and `logo-on-dark.svg`. Redraw rather than recolor where a shape reads differently light on
  dark.

Then write the `logo` block of `design/brand/guidelines.md` as "Write the brand notes" in the
[brand kit skill](../design-brand-kit/SKILL.md) says (each version with its `file`, and `on` for the ones that need
their own ground; `clearSpace`, `smallest`, `allowedOn`, `notOn`, `dont`). With no kit yet, propose the mark's
colors with their reason and leave the kit to that skill. Choosing colors, check the mark still reads with the
`color-vision` tool.

## Done when

With options only, there is no set for `check` to read: you have looked at all three side by side at each size, and
your message says the set is not made. With a chosen mark:

- The `check` tool reports nothing on `design/brand/`.
- You have looked at every file of the set on the ground it is for (`look.mjs --ground <color>`; a white mark on the
  default white is blank), at 512 pixels and the short form 32 and 16 pixels high, and the `board` tool's guidelines
  page shows each version readably (it needs an accepted kit).
- Your final message starts by reading back the brief, one line for the goal, the audience and each success
  outcome, with how the mark meets it or that it was not checked. Then the files, the idea in one sentence, the
  face and license, where it holds less well, and plainly that **no trademark search was made**: you compared it
  only with marks you know of and what they showed you, and they need a search before relying on it.

When the request started this stage as part of a run, go back to the plan in "Run the request" in the [start skill](../design-start/SKILL.md) when you finish.

If no person is there to answer, follow "When no person is there to answer" in the
[start skill](../design-start/SKILL.md): leave the three side by side, and build no set as if one were chosen.

If a tool this skill names is not offered, follow "The tools" in the [start skill](../design-start/SKILL.md).
