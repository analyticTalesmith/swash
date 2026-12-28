---
name: design-publication
description: Use when a person asks for a specification, user guide, manual, mini textbook or a series of lessons that people will read through, look things up in and print, delivered as a PDF (or another format they ask for), or asks to add a part to one (a cover, a section page) or a printer-friendly black-and-white version. Plans the parts, callouts and print trim, builds it as LaTeX when a TeX engine is already installed and as HTML with print CSS otherwise, and exports the PDF. Not for a report read once to decide, a slide deck or a web page.
---

# Publication

**The goal:** a work someone can read through, find their place in, look things up in and print: the reader's path as its order, a crash course before depth and reference at the back, callouts that each do one job, a self-check and a "go deeper" list closing each chapter that teaches, cited sources, an index, and a trim and ink that hold on paper. Delivered as a PDF, with its source beside it so it can be rebuilt.

**Why this shape:** a long work made page by page ends up as a web page saved as a PDF, where the reader has to read everything to find anything. Planning the order and the callouts first gives each page a reason, and building from what the person already has installed means nobody is asked to install a typesetting system for a guide.

**Think before the look:** read the [design-thinking core](../design-start/thinking.md) first. A spread is a beat, and the plan below is where the answers go.

## Settle the brief

Read `design/brand/brief.md` and `design/` when the repo has them. Settle, asking only what you cannot infer:

- **The kind and the reader:** specification, user guide, manual, mini textbook or lessons; who reads it, what they do with it (follow it, look things up, learn from it, print it), and what the first ten minutes should leave them able to do.
- **The content:** the material, commands, figures and sources. Invent none; mark a placeholder as the [artifact format](../design-start/artifacts.md) says and say what you invented.
- **The trim and the format:** the book size or paper (a small book size such as 6 × 9 in, A5, or the paper they name; ask whether they will print and fold it) and the format. PDF is the default; the HTML itself for a web version. Another format (EPUB, Word) only through a tool the person has installed: check for one, and when there is none, say the format needs a tool they don't have, name one, and deliver the PDF and the HTML.
- **The look:** the project's system in `design/`, a brand, or an aesthetic and how far to take it, and the sector. With none, offer to find an aesthetic by mood with the `knowledge-search` tool.

## Read the library

With the `knowledge-get` tool, read the `publication` medium (its reading order, callouts, learning, print, "How to make it" and how an aesthetic and sector come in), the aesthetic kit and the sector entry. For any picture, read the `pictures` entry. Queries describe the job, never the person's files.

## Decide how it opens

How the work opens is a choice made from the brief, like every other, and the plan states it with its reason so the person can ask for another. Three openings cover most work:

- **Straight in:** a title block (title, a line on what it is, version or date, who it is from) and a short lede, then the content on the same page. For a specification, a how-to or an internal manual read on screen: the reader came for the content, and a cover only puts a page between them and it.
- **A header graphic:** one picture or plate above the title block that names the topic or sets the tone, then the content. For a one-sitting explainer or a guide shared as a link, where the first screen has to say what this is about before a word is read.
- **Designed front matter:** a title page, contents when there is more than a handful of sections, and section openers that may carry their own graphic. For something handed out, printed, bound or kept: a course, a guide given away, a manual shipped with a product. Section openers earn their page once readers move through the work by its sections, and only then.

What decides it: how the work is met (opened in a browser, attached to a message, printed, kept on a shelf), whether it is read through or searched for one answer, whether it speaks for the brand to outsiders, how long it is, and its stakes. Every graphic at the opening has a job (naming the topic, setting the tone, helping the reader find their way) written beside it in the plan, and is drawn while looking like any other picture. A cover with no job is a page the reader turns past. The `publication` medium says more on each.

## Plan the whole before any page

Answer the [core's questions](../design-start/thinking.md) for the work in a line or two each, then write `design/work/<id>/plan.md`: the parts and chapters in the reader's order (orientation, a crash course that gets them working, the tasks or ideas in the order they meet them, then reference and an index), one line for each chapter's beat, the callout kinds the work will use with the one job each does, and for a teaching chapter its self-check and "go deeper". Add the opening and its reason, each figure with the question it answers, and the page count you are aiming for when the person gave one. Show it to the person and take their changes before any typesetting. When no person is there, follow "When no person is there to answer" in the [start skill](../design-start/SKILL.md).

## Choose the route by what is installed

Check whether a TeX engine is on the PATH (`latexmk`, `xelatex`, `lualatex` or `pdflatex`). TeX is never required; the choice is about quality and print, not about a rule.

- **TeX found:** write `design/work/<id>/book.tex`: a book class at the trim, a serif for long reading with a plain companion for code, `microtype`, the callouts as named environments (a label and a shape each, with grays that print in black), an index and contents. For OpenType fonts put `% !TEX program = lualatex` on the first line: LuaLaTeX gives `microtype` both of its adjustments, character protrusion and font expansion; plain `\usepackage{microtype}` turns them on. Its `spacing` option works under pdfTeX only and stops a LuaLaTeX build. XeLaTeX can't expand fonts: with XeLaTeX don't ask `microtype` for `expansion`, which stops the build, and expect protrusion only. An index style of your own goes through `imakeidx` as `\makeindex[options=-s <style>.ist]`, with the style beside the source; the export hands it to the indexer, which latexmk would otherwise run without it.
- **No TeX:** write `design/work/<id>/index.html` with print CSS: `@page` size and margins (a wider inner margin for binding), `break-after: avoid` on headings, `break-inside: avoid` on callouts and figures, callouts as named classes with a printed label so kind never rests on color, running heads and page numbers in `@page` margin boxes (the export says when the browser lacks them), a contents list and an index. Add `manifest.json` (`stage` `build`, `medium` `publication`, the trim as the canvas) as the artifact format says.

**Figures on the TeX route.** TeX can't include an SVG, so turn each figure into a vector PDF beside it with `node "${CLAUDE_PLUGIN_ROOT}/scripts/figure-pdf.mjs" <figure.svg> --fonts <fonts.css>` and include the PDF. It prints the figure with the browser the plugin already finds, at the SVG's own size, so its text stays text. `--fonts` names a small stylesheet of `@font-face` rules for the faces the work uses (a TeX install carries many as `.otf` files); give the same file to the look step (`look.mjs <figure.svg> --size <label>=<w>x<h> --fonts <fonts.css>`; without it the figure's text is drawn in a fallback face), so the figure you look at is set in the faces it will print in. Set a figure inline, at the sentence that points to it, when it must stay with its text, such as a step's screenshot or a plate that opens a lesson; let it float (`figure` with `[tbp]`) when it is referred to by number and may move to the next page top. Inline figures that don't fit leave white space at a page foot, and floats can drift past their own heading; fix either by looking, not by forcing every placement.

Imposition (the pages folded into a signature for a printed booklet) is offered on the TeX route only, with `--impose`. On the HTML route say so and suggest the printer's own booklet setting.

## Export

Run `node "${CLAUDE_PLUGIN_ROOT}/scripts/export-publication.mjs" design/work/<id>/index.html --out design/work/<id>/export/<name>.pdf` (or the `.tex`, with `--impose` when asked). It prints one line of JSON: the PDF's path, its page count, its trim in inches and the engine. A page count or trim that is not the plan's is a finding. With no TeX for a `.tex` source it stops and says what to install and that HTML is the other way; with a failing build it reports the engine's first error and line and leaves the last good PDF alone. A TeX build can ask to install a missing package; install what the source needs first, as the build runs unattended and stops after two minutes.

## Fit a page count

When the person names a length (twelve pages, one folded sheet), plan to it and then fit by cutting in this order: what the plan already marked as optional, repeated material (a box that restates the paragraph above it, a list that repeats the contents), then copy within each section, then figure sizes, and only last the type size, leading and margins, which keep the floors (body text no smaller than reads comfortably at the trim, margins that survive binding). Say what was cut, so the person can ask for it back. A count that can't be met without breaking a floor is reported with the nearest count that keeps them.

## Look before it is done

Render the pages and look at them: `node "${CLAUDE_PLUGIN_ROOT}/scripts/pdf-pages.mjs" design/work/<id>/export/<name>.pdf` writes one PNG per page and a sheet of thumbnails as spreads, and prints their paths. It uses a page renderer the person already has (`pdftoppm`, which MiKTeX includes and Poppler provides elsewhere, or `mutool`); with none it says what to install, and you say the pages were not looked at. Look at the first spread alone, then the sheet. Fix a heading stranded at a page foot, a split figure, a callout that runs over a page break and a heading with one word on its last line. On the HTML route also run the quick check as [Build](../design-build/SKILL.md) says. Then read one page as a black-only print: each callout's kind should show by its label and shape, and body text should pass the contrast floor in gray (check the pairs with the `contrast` tool).

## What the person asks for

The openings, the callout set and the trim above are proposals. When the person asks to add or change a part (a cover in a style they name, a full-bleed or illustrated opener, a section page, a header graphic, another chapter in the same style), make it in the work's existing system, or say what it adds to the system. Keep the floors: contrast, legibility at the trim, and a picture a stranger can name. If the ask works against the brief, say so in one line in your reply (a cover on a spec read on screen delays the reader), and in the plan too when no one is there, then do it unless they change their mind. An ask that would break a floor gets the nearest version that keeps it, and you say what changed. Change nothing they did not ask about.

**A printer-friendly black-and-white version** of a multi-page work is a second build from the same source, not a filter over the first. Meaning never rests on color alone: callouts keep their labels and shapes, chart series differ by pattern, line style or direct labels. Large solid fills go (a dark cover becomes type and line on paper, a filled band becomes a rule), grays stay light enough to print evenly on a home printer and dark enough to read, margins leave room for binding, and every page keeps its running head and page number. Read a page of it in grays only before handing it over.

## Files and labels

A publication writes its brief, plan, source, figures and export under `design/`, and no `design/swash.json`: nothing this skill runs reads it, and a later stage that runs the design-folder tools writes it then. When the run is unattended the work is a draft: say so once, small, in the title block or on the title page (for example "Draft: assumptions unconfirmed, see the brief"), never as a mark across every page, and tell the person it is theirs to remove when they accept the brief.

## Done when

- The plan states how the work opens and why, and each opening graphic's job.
- The plan was shown, and the chapters follow it; each callout has one named job; each teaching chapter closes with a self-check (answers set apart) and a "go deeper" list that says why each source is worth reading; claims carry their sources.
- The export printed the PDF's path, page count and trim, and the pages have been looked at.
- Your final message starts by reading back the brief's goal, audience and each success outcome, one line each, with how the result meets it or that it was not checked. It names the route taken and why, the files and where they are, the format delivered (and what could not be), and what you did not check.

If a tool this skill names is not offered, follow "The tools" in the [start skill](../design-start/SKILL.md).
