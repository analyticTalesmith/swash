---
id: text-sizes-in-rem
date: 2026-11-21
decision: Text sizes are set in rem, never px.
reasonType: requirement
considered:
  - option: px with a minimum size
    whyLost: px ignores the reader's browser text size setting.
files: [styles/site.css]
---

Readers who raise their browser's text size must get larger text. rem follows that setting and px does not. The fine print in `styles/site.css` still breaks this on purpose, so `prism check` has something to find.
