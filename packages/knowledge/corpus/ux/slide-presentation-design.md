---
id: slide-presentation-design
name: Slide / Presentation Design
summary: The macro-structure and content-density conventions of a single presentation slide, a distinct artifact scale from a web page.
scope: component
appliesTo:
  - slide
  - presentation
  - deck
  - pitch deck
  - slideshow
  - keynote
  - duarte
  - data slide
  - bullet points
requirements:
  - id: one-idea-per-slide
    rule: A slide should make exactly one point. If a slide's content could plausibly answer two different questions a viewer might ask, split it into two slides rather than one crowded one.
    when: Any slide carrying more than one distinct claim, metric, or argument.
  - id: text-density-thresholds
    rule: Keep slide text well under document-length. A slide carrying more than ~75 words has effectively become a document, not a slide; more than ~50 words and it starts functioning as a teleprompter script rather than a visual aid the audience actually looks at. Prefer replacing bulleted text with an image, diagram, or a small number of emphasized words over dense prose.
    when: Any slide with more than a few lines of body text — check the actual word count, don't eyeball it.
  - id: arrangement-six-tools
    rule: "Evaluate a slide's layout against six real, named arrangement dimensions, not vibes: Contrast (can the audience identify the main point at a glance), Flow (is the processing order obvious), Hierarchy (are relationships between elements visually clear), Unity (does the content read as belonging together), Proximity (does spacing communicate which elements relate), and Whitespace (is there enough open space around the important elements to isolate them, rather than crowding the whole canvas)."
    when: Any slide layout being authored or reviewed — use as a checklist, not just at the end.
  - id: data-slide-five-rules
    rule: "When a slide presents data, apply five concrete rules: tell the truth (don't distort scale/axes to exaggerate a trend), get to the point (the slide states the meaning of the data, not all of the data), pick the right chart type for the actual comparison being made (trends-over-time -> line, category comparison -> bar — the choice isn't arbitrary), highlight what's important (visually de-emphasize everything except the one takeaway value/trend), and keep it simple (a slide is not the right medium for a dense analytical chart — distribute detailed data as a handout instead, don't cram it onto the slide)."
    when: Any slide whose primary content is a chart, graph, or table of numbers.
  - id: chart-axis-consistency-across-slides
    rule: When consecutive slides each show a chart (e.g. a metric tracked across several time periods or segments, one chart per slide), keep the axis scale and orientation identical across all of them. A viewer should be able to compare slide-to-slide without the chart's shape misleadingly jumping because the axis rescaled.
    when: A sequence of 2+ slides each containing a comparable chart.
  - id: ten-twenty-thirty-budget
    rule: "For a pitch-style presentation specifically (not all presentations), use a starting budget: roughly 10 slides, a 20-minute delivery target, and no font smaller than 30pt anywhere on a slide (which structurally forces low text density). Treat this as a pitch-context default to deviate from deliberately, not a universal law for every presentation type."
    when: A pitch deck / investor-presentation-style generation request specifically, not a general slide-design request.
  - id: arc-fits-the-deck-type
    rule: Give a deck an arc before any slide is drawn, chosen by what the audience should do at the end. A pitch moves from tension to a proof-backed ask, a teaching deck builds each idea on the last and ends on what to keep, a report leads with its conclusion and carries one finding per slide, and a corporate update starts from where things stand. Write the arc as one line per slide naming its job, and drop a slide whose job another slide already does.
    when: Planning any deck, before choosing slide layouts, and again when a slide is added or cut.
  - id: talk-or-read-alone
    rule: Decide whether the deck is spoken or read alone, because they need different slides. A talk slide carries one point in large type and leaves the detail to the speaker; a slide read alone is complete without a speaker, with its sources and enough words to stand. A talk deck that will be sent on needs a read-alone version, not the same slides.
    when: Any deck whose brief does not say how it will be seen, and any deck that will be both presented and sent on.
defining:
  - one-idea-per-slide
  - text-density-thresholds
  - arrangement-six-tools
  - data-slide-five-rules
  - chart-axis-consistency-across-slides
  - arc-fits-the-deck-type
  - talk-or-read-alone
---
