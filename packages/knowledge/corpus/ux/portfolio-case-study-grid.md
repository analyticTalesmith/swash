---
id: portfolio-case-study-grid
name: Portfolio / Case-Study Grid
summary: The macro-structure of a portfolio or case-study index — a list of past work/projects that links out to a detail page per item.
scope: component
appliesTo:
  - portfolio
  - case study
  - case studies
  - project grid
  - project index
  - work index
  - project list
  - thumbnail grid
  - case study
  - project page
  - next project
requirements:
  - id: portfolio-list-over-dense-grid
    rule: Default a project/case-study index to a single-column (or narrow multi-column) list rather than a dense square-card grid when scannable titles and descriptions matter more than visual browsing. A dense grid is defensible when the work itself is primarily visual (a photography or design-object portfolio) and browsing-by-image is the actual task, but that's a deliberate exception, not the default.
    when: A portfolio or case-study index page choosing between a dense square-card grid and a single- or narrow-column list layout.
  - id: consistent-thumbnail-aspect-ratio
    rule: Keep every project/case-study thumbnail in the grid or list at a single consistent aspect ratio, cropping or framing source photography to fit rather than letting each item's image render at its native ratio. A grid of mismatched ratios reads as unpolished and measurably hurts engagement.
    when: Any portfolio/case-study index rendering heterogeneous source photography as thumbnails.
  - id: whole-card-click-target-via-title-link
    rule: "Make the entire card or row the click target, not just a small \"view project\" link, to provide a larger target. Concretely: link only the item's title, then use a CSS `::after` pseudo-element on that link, sized to cover the full card, rather than nesting multiple separate `<a>` elements inside one card."
    when: Any project/case-study card or row in a grid or list that links through to a detail page.
  - id: case-study-parts
    rule: "A case study opens with a short row of facts (role, year, team, length), tells the work in labelled parts such as challenge, approach and result, and ends with a way to get in touch and links to the previous and next project."
    when: "A single project or case study page in a portfolio."
defining:
  - portfolio-list-over-dense-grid
  - consistent-thumbnail-aspect-ratio
  - whole-card-click-target-via-title-link
fitsPages:
  - landing
  - marketing
  - docs
---

