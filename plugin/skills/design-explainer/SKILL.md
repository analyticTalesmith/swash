---
name: design-explainer
description: Use when the person wants a standalone image that explains something (how a system works, a process, an annotated illustration, or a one-image infographic from a small data set), delivered as a PNG and an SVG. Do not use it for a figure inside a page or deck, a social post or a chart in an app.
---

# Explainer image

**The goal:** one finished image that teaches one thing without the page around it, drawn in the person's
aesthetic and sector, checked at each of its canvases and true to its data, delivered as an SVG and a PNG.

**Why:** an explainer is lifted out of its page and studied, so a reader who cannot find the entry, follow the
path or trust a number has nothing else to fall back on. The medium keeps the form fixed, the aesthetic changes how
it is drawn, and the checks hold what a quick look misses.

**Think before the look:** read the [design-thinking core](../design-start/thinking.md) first. The image is one
beat, and its plan below is where the answers go.

## Before drawing

- Read the request for the question the image answers, who it is for, where it will be seen (an article, a
  document, a deck, alone) and what facts or data it rests on. Ask for what is missing. A number you were not
  given is sample content, marked as [the artifact format](../design-start/artifacts.md) says, and the image says
  "Illustrative data".
- Settle whether the image is plain or built on one [idea](../design-start/idea.md), before the aesthetic.
- Read the `explainer-image` medium with the `knowledge-get` tool (`kind: medium`) and follow its "How to make it"
  and "Bringing in an aesthetic and a sector". Read the sector entry: it says what stays plain.
- Take the aesthetic from the brief or a brand kit in `design/`; if there is none, find candidates with the
  `knowledge-search` tool (`kind: aesthetic`, `medium: explainer-image`, a register) and read the best against the
  subject and audience. Read the one you take with `knowledge-get`. Write the colour reason in a sentence: what
  colour must do in this picture (separate the series, mark the focus, hold the ground) and how the aesthetic and
  sector shape it. Check every text and mark pair with the `contrast` tool.
- Before the first file, write the image's choices and their reasons, and a reason for any named default it
  uses, in `design/reasons.md`, as "Reasons before the page" in the [build skill](../design-build/SKILL.md)
  says.
- Answer the [core's questions](../design-start/thinking.md) for the image, a line or two each, then plan with
  [Figures](../design-figures/SKILL.md): the point in a sentence that becomes the title, the form from
  the reader's question, the data's rows and units, and what a blank means. The medium names four forms (diagram,
  process, annotated illustration, infographic). If the point is two ideas, make two images.
- For any picture beyond the figure itself (an icon, a spot drawing), read the `pictures` entry with the
  `knowledge-get` tool: name it before drawing, look at it with `node "${CLAUDE_PLUGIN_ROOT}/scripts/look.mjs" <picture.svg> --size <label>=<w>x<h>` at full and
  small size, ask what a stranger would call it, and revise. Hand over a placeholder and art brief for what you cannot draw.
- Decide the canvases. The default is all three the medium lists (landscape, square, tall), because the image is
  shared in places you cannot choose. If the person needs one, build and check that one.

## Draw

- Build one page, `design/work/<id>/index.html`, with `manifest.json` (stage `build`, medium `explainer-image`,
  the main canvas). It holds one inline `<svg>` per canvas at exactly that canvas's size, each tagged as
  [Tagging an SVG figure](figures.md) says (the figure root, its data, keys, labels, boxes and connectors), and a
  few lines of CSS that show the one whose shape matches the viewport (`min-aspect-ratio: 3/2` for the landscape,
  `max-aspect-ratio: 3/4` for the tall, the square otherwise), so the page checks at each canvas and the other
  variants stay hidden. Everything the image needs is inside its svg.
- Lay out each canvas for its own shape and keep the content and the words the same: the landscape in rows or
  left to right, the square as a grid or ring, the tall in one column running down. Put the title at the entry
  point, the sentence on how to read the image under it, the figure, and the source and any note at the bottom,
  with margins that survive a crop.
- Size every mark from the data at one scale; never nudge one by eye. Label in place. Keep text at the sizes the
  medium gives, because the image is usually shown at half size or less.
- Draw the aesthetic into the ground, the line, the shapes, the title and the marks' surface; keep it off the
  numbers, the order and the scale. Keep a motif or texture off any fill that carries a value.
- Name what the image says in `<title>` and `<desc>`, and write the alt text in your report.

## Check

Open the page in your browser (the desktop app's browser, Claude in Chrome or a Playwright MCP server) at each
canvas's width and height, and run the quick check at each as [Build](../design-build/SKILL.md) says: run
`node "${CLAUDE_PLUGIN_ROOT}/scripts/design-check.mjs"`, read the file whose path it prints and run its whole text in the page. Besides the page rules it
reads the figure tags: a key entry with no mark, a label that collides or leaves the image, a connector through a
box, a bar or a number that differs from the data. Fix each finding at its cause and run it again; any finding
means the image is not done, except `corner-fit`, which is advice.

Then read the PNG yourself, at its full size and again small, with only the image in front of you: can you state
the point, find where to start, follow the path, and match every key entry to a mark? Look at what the check
cannot see: an aesthetic that fell flat, ornament that muddies a number, a path that makes the eye jump, a tall
canvas that is only the landscape squeezed.

With no browser, say plainly that nothing was rendered or checked.

## Export

Run `node "${CLAUDE_PLUGIN_ROOT}/scripts/export-image.mjs" design/work/<id>/index.html --out design/work/<id>/export`.
It writes an SVG and a PNG (twice the canvas size) per canvas, named after each svg's `data-canvas`. It needs a
Chrome or Edge on the machine; with none, deliver the SVGs and say the PNGs were not made. Open one PNG to confirm
it matches what you checked.

## Done when

- The check reports no findings (a `corner-fit` kept on purpose aside) at every canvas, and the PNG has been looked at.
- Every number in the image is in the data you were given or marked as sample.
- Your final message starts by reading back the brief: read back the brief's goal, audience and each success outcome,
  one line each, and say for each how the result meets it, or that it was not checked (with what would check it).
- You report: the files and where they are, the form chosen and why, the entries used, the colour reason, the alt
  text, and what you did not check.

If no person is there to answer, follow "When no person is there to answer" in the [start skill](../design-start/SKILL.md).

When the request started this stage as part of a run, go back to the plan in "Run the request" in the [start skill](../design-start/SKILL.md) when you finish.

If a tool this skill names is not offered, follow "The tools" in the [start skill](../design-start/SKILL.md).
