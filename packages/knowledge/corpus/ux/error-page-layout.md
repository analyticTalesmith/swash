---
id: error-page-layout
name: Error Page Layout (404 / Full-Page Error)
summary: The macro-structure of a full-page error state — 404 not found, or any other dead-end a visitor lands on directly rather than triggers mid-flow.
scope: component
appliesTo:
  - "404"
  - not found
  - error page
  - full page error
  - dead end
  - broken link
  - page not found
  - error state
requirements:
  - id: plain-language-no-blame-recovery-paths
    rule: State what happened in plain language — never a raw status code or stack trace as the primary message, and never phrasing that implies the visitor did something wrong. Pair that message with 2-4 concrete recovery paths (home, search, the most relevant nearby content), not a full sitemap dump.
    when: Any full-page error state a visitor lands on directly — 404 not found, a removed page, or an unreachable resource — as opposed to an inline error surfaced mid-flow.
  - id: minimal-layout-not-a-new-pattern
    rule: Keep a 404/error page's layout minimal — it is not the place to introduce a new visual pattern, a second CTA hierarchy, or a marketing pitch. A visitor here wants to leave the dead end quickly, not evaluate a new part of the product.
    when: Any full-page error state's own layout and content decisions, independent of the specific recovery paths chosen.
defining:
  - plain-language-no-blame-recovery-paths
  - minimal-layout-not-a-new-pattern
---

