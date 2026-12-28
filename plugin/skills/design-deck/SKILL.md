---
name: design-deck
description: Use when a person asks for a finished slide deck (a pitch, a lesson, a report, a company update), to be presented or read alone. Plans the storytelling arc for the deck's type, builds one HTML deck at the slide canvas from the project's system or an aesthetic, checks every slide and exports a PDF and an editable PowerPoint file. Not for the layout of a single slide, a social image or a web page.
---

# Deck

**The goal:** a finished deck the person can present or send: an arc that fits its type and how it will be seen,
one point to a slide, the same kit as the rest of the product, every slide checked at its real size, a deck that
presents from the browser with its notes, and a PDF and a PowerPoint file with one slide to a page and slide.

**Why this shape:** a deck made slide by slide drifts into a pile of topics with a repeating layout. Settling the
arc first, one job per slide, gives each slide a reason to exist and lets the person react to the story before
any slide is drawn. The deck is HTML because the checks read it as they read any page, and the browser that
checks it prints it.

**Think before the look:** read the [design-thinking core](../design-start/thinking.md) first. A slide is a beat,
and the arc is where its answers go.

## Settle the brief

Read `design/brand/brief.md` and `design/` when the repo has them. Settle, asking only what you cannot infer:

- **The deck's type:** a pitch, a lesson, a report or a company update. It picks the arc.
- **How it will be seen:** spoken to a room, or read alone. They need different slides, so the brief must say.
  When it is both, build the talk deck, and offer the read-alone version as a second deck with the speaker's
  words written into it.
- **The audience and what they should do at the end:** the one thing the arc exists to bring about.
- **The content:** the real figures, names, claims and sources. Invent nothing; mark a placeholder figure as the
  [artifact format](../design-start/artifacts.md) says, and say what you invented.
- **The look:** the project's system in `design/`, or a brand, or an aesthetic and how far to take it, and the
  sector. With none of these, offer to find an aesthetic by mood with the `knowledge-search` tool.
- **The idea:** none, or one the whole deck is built on, [found](../design-start/idea.md) before the arc.

## Read the library

With the `knowledge-get` tool, read the `deck` medium entry (its arc for this deck type, "How to make it" and how
an aesthetic and a sector come in), the UX entry `slide-presentation-design`, the aesthetic kit and the sector
entry. Read the [figures skill](../design-figures/SKILL.md) before drawing a chart or a diagram. For any picture
the slides need, read the `pictures` entry with the `knowledge-get` tool: name the picture for each beat, look at
what you draw with `node "${CLAUDE_PLUGIN_ROOT}/scripts/look.mjs" <picture.svg> --size <label>=<w>x<h>` and ask what a stranger would call it, and hand over a marked placeholder and art brief for a photo or detailed illustration. Queries
describe the job, never the person's files.

## Plan the arc

Answer the [core's questions](../design-start/thinking.md) for the deck in a line or two each, then write the arc
from them before any HTML: one line per slide, naming the slide's beat (what it does for the audience, such as
"make the problem felt" or "prove it works"), not its title, then the form that suits it (a key figure, a
comparison, a quotation, a diagram) and why. Size the slides by the story, as the core's unit question says,
not one to a fact. Check that every beat is needed, no two repeat, the first earns the next, and the last is the
action or the takeaway the brief asked for. Keep the slide count to what the story needs and the time allows; a slide the person asks for is added in the deck's system, with a line when it works against the arc.

Write it as the goal tree in the [artifact format](../design-start/artifacts.md): `design/work/<id>/tree.yaml`
with an ordered root, each slide a child whose `id` is the slide's `data-swash-id`, its `goal` the job, and
`form` and `why` for its shape. Show the arc to the person and take their changes before building. When no
person is there, follow "When no person is there to answer" in the [start skill](../design-start/SKILL.md).

## Build the deck

One self-contained `design/work/<id>/index.html` and its `manifest.json` (`stage` `build`, `medium` `deck`,
`canvas` `slide`), no network requests. The deck's structure:

- `<html data-reading="talk">` for a deck to be spoken, `data-reading="alone"` for one read alone. The check
  holds a talk to its text floor [rule: talk-text-minimum] and reads this mark to know which it is.
- One `<section data-swash-id="...">` per slide, each exactly the slide canvas and clipping nothing that is
  meant to show [rule: fits-the-canvas]. Content that does not fit is cut, made smaller within the floor, or
  moved to another slide or to the speaker's notes; a slide never scrolls.
- The page itself scrolls, one slide after another: never wrap the slides in a scroller as big as the slide, which
  the check reads as one more slide and reports as spilling. Keep controls and counters off the slide's content.
- The deck's one script is [present.js](present.js), put in a `<script>` at the end of the body as it is. It pages
  by keyboard (arrows, space, page keys, home and end), and at `#present` it shows one slide full screen, steps
  the builds by key, shows the slide number and opens a speaker view (key S) with the notes and the next slide.
  Reading it first says what the deck's markup must hold: slides as `section[data-swash-id]` at the canvas size.
- Fit the deck to the window in CSS, by zooming each slide by the smaller of the window's width and height
  over the canvas's. A script that rescales on resize races with a check that resizes the window and reads the page
  at once, and the check then sees the old size.
- Print styles that set the page to the slide's size with no margin and break after each slide, so the browser
  prints one slide to a page, with the zoom set back to one.
- A build (a figure or line that arrives on a keypress) is hidden only when the deck is presenting, such as
  when the address ends in `#present`. In every other state, print and check included, it shows whole.
- A talk's notes, where the speaker's detail goes, in one `<aside class="notes" hidden>` in the slide: the speaker
  view shows it and the PowerPoint file carries it as the slide's speaker notes. Notes are plain text.
- The review page lists a finished deck and plays it in Live through `present.js`, so give the person that path too
  (the `board` tool writes it): they judge the builds and transitions there and mark slides up in Still.

Build from the project's tokens when `design/` has them (ask the `context` tool by job, as the
[build skill](../design-build/SKILL.md) says, and follow its missing-component and missing-token handling);
otherwise write the aesthetic's colours, type and spacing once, as custom properties at the top, named by role.
Where a decision in the answer carries `replacedBy`, follow the note it names: that is the choice that stands now.
State the colour reason at the top of the file: the brand first, then the aesthetic's colour character, then
the sector's tone. Before the first file, write the deck's choices and their reasons, and a reason for any named
default it uses, in `design/reasons.md`, as "Reasons before the page" in the build skill says. Use them for every colour [rule: off-system-colour], space [rule: off-system-spacing] and
type value [rule: off-system-type]; set text in relative units from a type scale [rule: text-size-relative],
readable [rule: text-contrast-minimum] and in measure [rule: line-length-maximum]. Give motion a reduced-motion
version [rule: motion-reduced].

Decisions that make it a deck rather than a page:

- **One point to a slide,** its headline chosen by job as the medium entry says. Vary the slides' form and
  density as the story moves; a deck of one layout repeated reads as a template.
- **The aesthetic where the entry says it lands:** the title, dividers and closing slide, the ground, the frame
  around figures. What the sector protects, such as figures and their sources, stays plain.
- **A talk shows the point being made and no more,** in type the back of the room reads: no paragraphs, no
  faint secondary text. A deck read alone is complete without a speaker: sentences for headlines, labelled
  figures with their sources, and slide colour that varies while margins, type, logo corner and folio stay put.
- **Keep the frame fixed across the deck:** title position, margins, folio, logo corner.
- **Figures** by the figures skill, each with a real region, one idea, its key number large with its unit
  lighter. Pictures the person has not supplied are placeholders.
- At the top of the file, a comment naming the knowledge entries used (medium `deck`, ux
  `slide-presentation-design`, the aesthetic and sector), the deck type, and the colour reason.

## Check every slide

Open the deck at exactly the slide canvas's width and height (the `deck` entry gives them), and with every build
shown. Run `node "${CLAUDE_PLUGIN_ROOT}/scripts/design-check.mjs"`, read the file whose path it prints and run its
whole text in the page with the browser's JavaScript tool: its value is the report, and any finding means the deck is not done, except `corner-fit`, which is advice. Read the
browser's console for errors too: the check runs after load and cannot see an error the page threw while loading. Then take each
slide in turn and look at it yourself: the check does not see a heading that crowds its subtitle, a big number
against its caption, a figure pushed into a corner, a slide that repeats its neighbour, a typo in display text,
or an aesthetic that fell flat. It also does not see text that stays inside the canvas but crosses the frame
you set (the folio, the footer, the margin), a word broken at a hyphen, a widow alone on its last line, or a
caption that wraps into the next block, so look for each. Text inside an SVG is left unverified under the talk
floor [rule: talk-text-minimum]: set it in the page's own text where you can, and measure it yourself where you
cannot. Run the `verify` tool too: it draws the deck at the canvas and finds named defaults the quick check leaves out,
such as a heavy shadow on a slide. Fix at the cause and check again. With a system in `design/`, run the `check`
tool on the files you changed as the build skill says. Never switch a rule off or except a finding to clear it.

For a deck read alone, also read the whole export without a speaker: every figure says what it measures and
where it came from, and nothing depends on a build.

With no browser, say plainly that nothing was rendered, and which slides a person should look at.

## Export

Run `node "${CLAUDE_PLUGIN_ROOT}/scripts/export-deck.mjs" <deck.html> <deck.pdf>`: it prints the deck with the
installed browser and exits with a problem when the pages do not number the slides. It also writes `<deck>.pptx`
beside the PDF: one slide per slide, the deck's fonts and colours as the file's theme, text as editable text and
the notes as speaker notes. A slide whose layout has no native PowerPoint form (an inline figure, a transform)
becomes a picture of the slide, and the report the script prints names each one. Open the PDF and look at it, and
tell the person which slides are pictures and so cannot be edited; they can redraw those in PowerPoint or ask
for the slide to be rebuilt as text and shapes. You cannot open the `.pptx` in PowerPoint, Keynote or Google
Slides: say that you did not. Put the files in the person's folder as they ask, such as beside the deck, and say
where they are.

## Done when

- The deck checks clean at the slide canvas, with every slide looked at.
- The arc is in `tree.yaml`, names each slide's job, and fits the deck's type and how it will be seen.
- The PDF holds one page per slide, the `.pptx` one slide per slide, and the report's pictures are named.
- `#present` was opened and a slide, a build and the speaker view were seen to work, or you say they were not.
- Your final message starts by reading back the brief: read back the brief's goal, audience and each success outcome,
  one line each, and say for each how the result meets it, or that it was not checked (with what would check it).
- You report: the deck's type and reading, the arc in a line each, where the files are, the entries used, the
  colour reason, the decisions followed by id, what you invented, the findings left open with their reasons, and
  what you did not look at.

When the request started this stage as part of a run, go back to the plan in "Run the request" in the [start skill](../design-start/SKILL.md) when you finish.

If a tool this skill names is not offered, follow "The tools" in the [start skill](../design-start/SKILL.md).
