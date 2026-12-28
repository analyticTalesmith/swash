---
id: report-document-design
name: Report / Long-Form Document Design
summary: The macro-typography and page-craft conventions for long-form reports and documents (proposals, whitepapers, print-adjacent PDFs) — a scope distinct from UI component libraries, which don't cover paragraph-level typesetting at all.
scope: component
appliesTo:
  - report
  - document
  - long-form
  - typography
  - typesetting
  - print
  - pdf
  - whitepaper
  - proposal
  - paragraph
  - summary
  - margin notes
  - side notes
  - figure caption
  - code example
  - links
  - essay
requirements:
  - id: body-text-point-size
    rule: Set body text at 10-12 points for printed/print-adjacent documents, or 15-25 pixels for the same content read on a screen — the two contexts need different sizes, not one number copied across both.
    when: Any long-form document's body text (not UI chrome, which follows its own type scale).
  - id: line-spacing-ratio
    rule: Set line spacing (leading) to 120-145% of the body text's point size — not the browser/word-processor default of exactly 100% or a single flat pixel value applied regardless of font size.
    when: Any long-form document body text.
  - id: line-length-characters
    rule: Keep line length (measure) to 45-90 characters including spaces. A full-viewport-width text column on a wide screen reliably exceeds this and should be constrained with a max-width, not left to fill the container.
    when: Any long-form document's body text column, especially on wide viewports.
  - id: paragraph-spacing-vs-indent
    rule: Treat a first-line indent and space-between-paragraphs as two alternative ways to mark a new paragraph, not additive decoration — pick one convention for the document, not both layered on the same paragraph break. If using space-between, 50-100% of the body text size (for example, 4-10pt) is the real range; if using an indent, one to four times the point size.
    when: Any long-form document with multiple paragraphs.
  - id: curly-quotes
    rule: Use real typographic (curly) quotation marks and apostrophes, never the straight-quote ASCII characters a default text input or unconfigured CMS often produces.
    when: Any quoted text or possessive/contraction apostrophe in a long-form document.
  - id: hyphenation-with-justification
    rule: If body text is justified (flush on both left and right edges), hyphenation must be enabled — justified text without hyphenation produces visibly uneven word spacing (rivers of white space) as the browser/renderer stretches short lines to fill the measure.
    when: Any justified-alignment body text block.
  - id: bold-italic-never-combined
    rule: Use bold or italic for emphasis, minimally, and never apply both to the same span of text simultaneously (bold-italic reads as visual noise, not double emphasis).
    when: Any emphasized text span in a long-form document.
  - id: all-caps-letterspacing
    rule: All-caps or small-caps text needs 5-12% extra letterspacing (tracking) beyond the font's default — capital letters set at normal tracking read as visually cramped compared to mixed-case text at the same tracking.
    when: Any all-caps or small-caps text treatment (section labels, eyebrow text) longer than a couple of words — keep all-caps usage under one line of text.
  - id: summary-under-the-title
    rule: "Put a one-line summary of the takeaway right under the title, and open a long chapter or guide with what the reader will have or know by the end."
    when: "Any article, report, guide or chapter longer than a few screens."
  - id: notes-beside-the-text
    rule: "Set notes, asides and small figures beside the sentence they belong to, in the margin, on wide screens, and fold them into the column under that paragraph on narrow ones. Footnotes at the foot of a long page make the reader jump."
    when: "A long document with notes, asides or references, read on screen."
  - id: figures-numbered-with-reading-captions
    rule: "Number figures and tables, refer to them by number in the text, and give each a caption that says how to read it: what the colours, shapes or highlighted parts mean."
    when: "A document with more than one figure or table."
  - id: code-beside-its-result
    rule: "Show an example's result right next to or under the code that makes it, mark the lines under discussion and grey the unchanged ones, and give the block a copy button and a label saying what file or language it is."
    when: "Technical documents, tutorials and docs with code examples."
  - id: links-look-like-links
    rule: "Make links in running text look like links: a visible underline or a clear colour and weight difference from the body, kept the same throughout. Small caps, faint grey or plain black links are missed."
    when: "Any link inside body text."
  - id: essays-may-skip-headings
    rule: "A personal essay read from start to finish may run without headings when it can be read in one sitting and marks its turns with section breaks. Reference text, documentation, guides and reports always get headings."
    when: "Deciding whether a long text needs headings."
defining:
  - body-text-point-size
  - line-spacing-ratio
  - line-length-characters
  - paragraph-spacing-vs-indent
  - curly-quotes
  - hyphenation-with-justification
  - bold-italic-never-combined
  - all-caps-letterspacing
fitsPages:
  - docs
  - marketing
avoidPages:
  - dashboard
  - app
---

## About

Use consistent typography to make reports readable and easy to scan.
