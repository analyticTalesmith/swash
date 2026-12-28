# 0018: A deck exports to an editable PowerPoint file with pptxgenjs, bundled into the plugin

**Status:** accepted, 2026-12-15 (owner, approving the recommendation that an editable PowerPoint export is worth a new dependency such as
`pptxgenjs` and a decision record).

## Context

Story E.3 and the owner's ask of 2026-12-15 need a deck to open in PowerPoint, Keynote and Google Slides as an
editable file. Today a deck is one HTML file at the slide canvas with a PDF made by the installed browser
(`plugin/scripts/export-deck.mjs`). A PDF cannot be edited, and no platform feature writes a `.pptx`. A `.pptx`
is a zip of Office Open XML parts (slides, notes, a theme, media); writing one by hand means owning its content
types, relationships and shape markup, and getting them wrong gives a file PowerPoint "repairs" or refuses.

The plugin runs on the user's machine and installs nothing (ADR 0011, 0015): its scripts import only Node
built-ins, and the one thing it may bundle is built output of this repo, rebuilt by a script and checked for
staleness in `npm run check`.

## Options

- **Do nothing.** PDF only. A person who wants to change a slide edits the HTML.
- **Write the OOXML ourselves** with only a zip writer. No dependency, but about a thousand lines of format
  knowledge to own and keep valid across PowerPoint, Keynote and Google Slides.
- **`pptxgenjs`,** bundled into one committed file. A maintained generator with text runs, shapes, images,
  speaker notes and a theme, built for the same job.
- **`python-pptx` or a cloud converter.** A second runtime, or a network call that sends the user's deck away
  (ADR 0011 forbids it).

## Decision

The third option.

1. **`pptxgenjs` 4.0.1 (MIT) and `jszip` 3.10.1 (used under its MIT terms; it is dual-licensed MIT or GPL)** are
   exact-pinned **dev** dependencies of the repo. `jszip` is already pptxgenjs's own dependency; the build
   patches the file's theme colours with it and the tests read the `.pptx` back with it.
2. **They are bundled, not installed by users.** `apps/local/scripts/build.mjs` builds
   `apps/local/src/deck-pptx.ts` and both packages into `plugin/dist/deck-pptx.js`, committed and checked for
   staleness like the other built files. `export-deck.mjs` imports that file by a relative path, so a user
   installs nothing and the plugin still imports no npm package at run time (ADR 0015).
3. **The browser measures, the bundle writes.** `export-deck.mjs` reads each slide's text, boxes and pictures
   from the page the browser already opened for the PDF, and hands that model to the bundle. The bundle holds no
   browser code and the script holds no `.pptx` code.
4. **Native where the layout allows, a picture otherwise.** Text is text runs in the kit's fonts and colours,
   boxes are shapes, notes are speaker notes, and the file's theme carries the kit's fonts and colours. A slide
   with a layout that has no native form (an inline figure, a canvas, a transform) becomes a picture of the slide,
   and the export's report names it. That bound is the cost accepted for layout fidelity.

## Consequences

- A person can open the deck in PowerPoint, Keynote or Google Slides and edit the words; the PDF stays for
  reading and sending.
- **Cost accepted:** pptxgenjs is about 2.6 MB unpacked, and the committed bundle is about 1.5 MB, left
  unminified like the server's; one more committed built file whose diff is noisy; a dozen small transitive
  packages (`image-size`, `lie`, `pako`, `readable-stream` and its helpers), all MIT or ISC, none with an install
  script. pptxgenjs also lists an npm package
  named `https`, an empty stub: Node's own `https` is used in the bundle. Fidelity is bounded: gradients, borders
  on single sides, rounded corners and CSS effects are dropped from native slides, and a slide that needs them is
  a picture.
- The package is pure JavaScript with no install script or native build, and runs on Node 24. It was last
  published 2025-06-26, so maintenance is slow; the bundle freezes the version we ship.
- Opening the file in PowerPoint and Google Slides is a manual check; the tests read the XML back.

## How we'd know it was wrong

- A person reports a file PowerPoint repairs or Google Slides renders badly, more than once, on a deck from a
  real run.
- Most slides of real decks fall back to pictures, so the editable file is not editable (the report counts them).
- pptxgenjs stops being maintained and a Node or Office change breaks it.
- **Revisit when:** a year from now, or when a theme export needs a real slide master,
  which pptxgenjs's master support may not give.
