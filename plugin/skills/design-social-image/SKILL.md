---
name: design-social-image
description: Use when a person asks for a finished social image (an announcement, an offer, a quote, a one-image infographic, or a carousel) to post in a feed or story. Settles the message, the platform sizes and single image or carousel, builds one HTML page from the project's system or an aesthetic, checks every canvas including the image shrunk to a thumbnail, and exports a PNG per canvas or frame. Also the header, banner or inline picture of a marketing or outreach email, and a poster, flyer, billboard or web ad, and a site's favicon, home-screen icons and shared-link (Open Graph) picture, and a brand's printed pieces such as business cards, labels, letterheads and packaging. Not for a web page, a slide deck, an email's layout or an explainer image meant to stand alone.
---

# Social image

**The goal:** a social image ready to post: one message that lands in the second a thumb stops, drawn in the
person's kit, at each size the medium names, still readable when the feed shrinks it to a thumbnail, and exported
as a PNG at each canvas's exact size. A carousel's frames read as one set.

**Why this shape:** a feed shows the image small, among many others, with the caption unread, and each platform
crops it differently, so one image stretched to fit fails somewhere. Settling the message first, then arranging the
same words for each shape, keeps the image about one thing. The page is HTML because the checks read it as they
read any page, and the browser that checks it draws the PNG.

**Think before the look:** read the [design-thinking core](../design-start/thinking.md) first. An image is one
beat and a carousel frame is one beat, and the plan below is where its answers go.

## Settle the brief

Read `design/brand/brief.md` and `design/` when the repo has them. Settle, asking only what you cannot infer:

- **The message:** the core's answers to what it must get across, to whom, and the one action, plus what happens
  after. An image that only shows options has no message yet. Write the headline in as few words as will carry it.
- **Single image or carousel.** One message that fits alone is one image; a sequence (steps, reasons, a story) is
  a carousel.
- **Where it goes:** the feeds and stories it will be posted to. With no answer, build every canvas the `social-image`
  medium lists, because the image is shared in places you cannot choose. A carousel is built at one canvas, the
  portrait unless the person says the square.
- **The content:** the real words, dates, prices, names. Invent nothing; mark a placeholder as the
  [artifact format](../design-start/artifacts.md) says, and say what you invented.
- **The look:** the project's system in `design/`, or a brand, or an aesthetic and how far to take it, and the
  sector. With none of these, offer to find an aesthetic by mood with the `knowledge-search` tool
  (`kind: aesthetic`, `medium: social-image`).
- **The idea:** none, or one the image or carousel is built on, [found](../design-start/idea.md) before the look.

## Read the library

With the `knowledge-get` tool, read the `social-image` medium (its canvases, forms, carousel plan, and how an
aesthetic and a sector come in), the aesthetic kit and the sector entry; read the
[figures skill](../design-figures/SKILL.md) before drawing a chart. Queries describe the job, never the person's
files. Write the colour reason in a sentence: what colour must do at a glance (stop the eye, separate headline from
ground, mark the action) and how the aesthetic and the sector shape it. Check every text and mark pair with the
`contrast` tool. Before the first file, write the image's choices and their reasons, and a reason for any named
default it uses, in `design/reasons.md`, as "Reasons before the page" in the
[build skill](../design-build/SKILL.md) says.

## Plan the canvases

For each canvas, write down where the headline, the one graphic, the detail and the action go, from its shape and
what the platform covers (the medium says where). The words stay the same in every canvas; the arrangement
changes. Write the rest of the core's answers beside the plan, a line or two each. For a carousel, write the frames
before drawing: one line each naming its beat, the thing that changes from frame to frame, and what stays fixed, as the medium's carousel plan says. Show the plan to the person when one is
there, and take their changes first. When no person is there, follow "When no person is there to answer" in the
[start skill](../design-start/SKILL.md).

## Build the page

One self-contained `design/work/<id>/index.html` and `manifest.json` (`stage` `build`, `medium` `social-image`, the
main canvas), no network requests.

- `<html data-reading="glance">`, so the check knows the image is judged small.
- One `<section data-canvas="<canvas name>" data-swash-id="...">` per canvas (or per carousel frame), exactly
  that canvas's width and height, with `overflow: hidden`, clipping nothing meant to show [rule: fits-the-canvas].
- The headline in each section carries the attribute `data-headline`; the check holds it to its size at thumbnail
  width [rule: thumbnail-text-minimum]. Mark the headline element itself, one per canvas or frame.
- **A single image or announcement:** show the one section that matches the window's shape, by aspect-ratio media
  queries with ranges that do not overlap, so the page checks and exports at each canvas and the others stay hidden.
- **A carousel:** one section per frame with an `id` (`frame-1`...), one shown at a time: the one the address
  names (`#frame-2`), else the first: `section { display: none }`, then `section:target,
body:not(:has(section:target)) section:first-of-type { display: block }`. Fit the frame to the window by zooming by the smaller of the window's width and
  height over the canvas's, in CSS, so a window of another shape never scrolls.
- Colours, type and spacing from the project's tokens when `design/` has them (ask the `context` tool by job, as
  the [build skill](../design-build/SKILL.md) says, and where a decision carries `replacedBy`, follow the note it
  names, as that is the choice that stands now); otherwise write the aesthetic's values once, as custom
  properties named by role, with the colour reason in a comment at the top, and use them for every colour
  [rule: off-system-colour], space [rule: off-system-spacing] and type value [rule: off-system-type]. Give motion a
  reduced-motion version [rule: motion-reduced].
- A comment at the top naming the entries used (medium, aesthetic, sector), the form, and the colour reason.

Decisions that make it a social image rather than a page:

- **One focal point and one message.** The headline is the largest thing, in a few words; the detail is a line;
  the action is last and short. Cut words before shrinking them.
- **Weight over fineness.** Give the aesthetic to the ground, the headline's letterforms, one big graphic and the
  frame. Thin lines, small ornament and texture disappear or merge when shrunk, so keep them quiet or leave them out.
- **Keep clear of what every crop and platform covers,** as the medium says, in each canvas.
- **What the sector protects stays plain:** prices, dates, times, terms and anything a reader acts on.
- **A shape that crosses from one frame to the next** must leave one frame and enter the next at the same height
  and angle: work out its edge points from one line's equation rather than by eye.
- **A carousel's frame is fixed** (margins, type, logo corner, a position marker such as 2 of 3) and one thing
  changes per frame. Each frame passes every check alone.
- **Pictures:** read the `pictures` entry with the `knowledge-get` tool before drawing any. Name each frame's
  picture first, draw what reads, look at it with `node "${CLAUDE_PLUGIN_ROOT}/scripts/look.mjs" <picture.svg> --size <label>=<w>x<h>` at the
  canvases it is shown and as a thumbnail, ask what a stranger would call it, and revise. Hand over a marked placeholder and an
  art brief for what you cannot draw. Say in your final message how many rounds each picture took and which still do not read.

## Email pictures

For a header, banner or inline picture of an email, read the `email-image` medium instead of `social-image` and
follow the steps above for it, with these changes (the email's own layout and HTML are not this skill's):

- **PNG only.** SVG and web fonts are patchy across email clients, so draw the words into the picture and export a PNG. Say so
  when asked for an SVG or a web font. When motion is asked for, say that some clients (Outlook for Windows among them) show only a GIF's first
  frame, so that frame must carry the message; the plugin does not write an animated GIF.
- **Give it its own ground.** Do not leave a transparent edge, and never dark words on transparency, so it holds
  when the client darkens the inbox. Look at the exported PNG on a white and on a black ground (a scratch page with
  the `<img>` on each), and at 600 and about 320 pixels wide.
- **Export at twice the canvas:** `--scale 2`, so a 600 wide canvas gives a 1200 wide PNG. Then check each file
  against the budget (100 KB per picture, about 300 KB for an email's pictures together); reduce colors and
  dimensions until it fits, or say by how much it is over and what would bring it under.
- **Hand over the words too:** the alt text, which says what the picture says and not what it shows, and the line of
  live text to put beside it. Say what you changed to make it hold on dark, and why.

## Posters, flyers, billboards and web ads

Read the `poster` medium instead of `social-image` and follow the steps above for it, with these changes. Settle the
budget first (who meets the piece where, for how long, from how far), then what it says; show what you moved off the
piece and where it went. A post for a feed or story stays `social-image`, even when the person calls it an ad or a
poster. Make the pieces asked for, at the person's sizes, each as its own `design/work/<id>/` page
(`medium` `poster`), since each carries a different amount. An aesthetic need not list this medium, so search
without the `medium` filter. The checks judge fit only at the medium's listed sizes, so at any other size look at
every edge of the export for cut-off words, and report that no check judged it.

- **One page, true to size on paper.** A printed piece is a section at its size with the extra past the edge (96 to
  the inch), with `@page { size: <width> <height>; margin: 0 }` and `print-color-adjust: exact`. A flyer's two sides
  are two sections, each on its own printed page, shown one at a time on screen by `#front` and `#back`. Fit a
  section to the window as for a carousel frame, inside `@media screen` so print keeps the true size.
- **Look at it from where they are.** Before judging it at full size, export a shot at the reader's distance and look
  at the PNG at its actual size: `--shot far=1752x2328 --scale 0.1` is an 18 × 24 in poster from 20 ft with your screen at 2 ft.
  For a page at true size the scale is your distance over theirs; for a billboard drawn smaller, it is its real width
  times your distance over theirs, in inches, times 96, over the canvas width. Do the same for the few-steps reading,
  and say what a stranger would get from each. If it may be photocopied, look at a gray copy too.
- **Which check is the test.** The thumbnail check [rule: thumbnail-text-minimum] is a web ad's test: mark
  `data-reading="glance"` and `data-headline` there and on any piece's headline. On paper or a billboard it is only a
  floor far below what distance needs, so passing it says nothing about whether the piece carries; the far look does.
  Judge each piece at its own canvas: `verify` also draws it at the medium's other sizes, which are other pieces'.
- **Export.** A PNG for screens with `export-image.mjs` at `--scale 1`. For paper, `node
"${CLAUDE_PLUGIN_ROOT}/scripts/export-publication.mjs" design/work/<id>/index.html --out design/work/<id>/export/<name>.pdf`;
  confirm the page count and size it prints. Its `trim` is the sheet with the extra on every side, so give the person
  that and the finished size, and say the file is in screen colors, to be proofed by the printer.
- **Read back** the when, where and how to act character by character against what you were given.

## Site icons and link previews

For a favicon, home-screen icons or the picture a shared link shows, follow [site-identity.md](site-identity.md).

## Printed brand pieces

For a business card, letterhead, label, tag, box or anything else people hold, follow [printed-piece.md](printed-piece.md).

## Check every canvas

Open the page in your browser (the desktop app's browser, Claude in Chrome or a Playwright MCP server) at each
canvas's exact width and height, and run the quick check at each as [Build](../design-build/SKILL.md) says: run
`node "${CLAUDE_PLUGIN_ROOT}/scripts/design-check.mjs"`, read the file whose path it prints and run its whole text in the page. For a carousel, whose frame is zoomed in any other window (so the thumbnail check judges it truly only at its own
canvas), set `location.hash` to each frame in turn and run it again. Any finding means the image is not done, except `corner-fit`, which is advice; fix at the cause.
Run the `verify` tool too, which draws the page at each canvas and finds named defaults the quick check leaves out. With a
system in `design/`, run the `check` tool on the files you changed. Never switch a rule off or except a finding to
clear it.

Then look at each canvas yourself, small. The check holds the headline's size; it does not see whether the
message lands. Export first (below), then show the PNGs at about the width of a thumbnail (an `<img>` a few hundred
pixels wide on a scratch page) and ask, with nothing else in front of you: what is the message, and what is the
one thing I would be looking at? Look also for what no rule sees: words in the area a platform covers, a square
whose message sits at the sides where a grid crops it, ornament that merges into a band when shrunk, a headline
or detail line that wraps into a widow (balance the wrap or reword), a shape that rests on another where the
aesthetic says it floats, a frame that only repeats its neighbour, and an aesthetic that fell flat.

With no browser, say plainly that nothing was rendered or checked.

## Export

Run `node "${CLAUDE_PLUGIN_ROOT}/scripts/export-image.mjs" design/work/<id>/index.html --out design/work/<id>/export --scale 1`
with one `--shot <name>=<width>x<height>` for each canvas, and for each carousel frame
`--shot frame-2=<width>x<height>#frame-2`. It writes `<page>-<name>.png` at exactly that size. It needs a Chrome or
Edge on the machine; with none, say the PNGs were not made. Open each PNG, and confirm it matches what you checked.

## Done when

- The check reports no findings (a `corner-fit` kept on purpose aside) at every canvas (every frame, for a carousel), and each PNG has been looked at,
  small and at full size.
- Every figure and claim is in what you were given or marked as sample.
- Your final message starts by reading back the brief: read back the brief's goal, audience and each success outcome,
  one line each, and say for each how the result meets it, or that it was not checked (with what would check it).
- You report: the files and where they are, the form chosen and why, the canvases, the entries used, the colour
  reason, the alt text for each image, the findings left open with their reasons, and what you did not look at.

When the request started this stage as part of a run, go back to the plan in "Run the request" in the [start skill](../design-start/SKILL.md) when you finish.

If a tool this skill names is not offered, follow "The tools" in the [start skill](../design-start/SKILL.md).
