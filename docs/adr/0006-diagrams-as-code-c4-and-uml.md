# 0006: Diagrams as code: C4 and UML in Mermaid, organised by 4+1 views

**Status:** accepted, 2026-12-10 (owner decision in chat)

## Context
One owner builds Swash through many Claude sessions, so its design has to stay visible, current and
reviewable: each session needs a true picture of the system before it changes it. Diagrams drawn in a
separate tool drift from the code and can't be reviewed in a pull request. Options: Mermaid in Markdown,
Structurizr DSL (one model, many C4 views), PlantUML (full UML), or a drawing tool.

## Decision
- Mermaid in Markdown under `docs/architecture/`, one question per diagram, organised by Kruchten's 4+1 views
  with C4 for the structural zoom levels and UML for behaviour (sequence, state machine, activity) and for the
  domain (class diagrams with DDD stereotypes).
- Trust boundaries and threats are a view of their own, kept in step with the test strategy's security risk
  classes.
- A change that alters what a view shows updates that view in the same pull request; review checks it.

## Consequences
- Diagrams render on GitHub and in most editors with no build step, and diffs are readable.
- Mermaid has no real C4 or package-diagram type, so those are styled flowcharts; boxes repeat across C4
  levels by hand. If they start to drift, assess Structurizr DSL as the single model (tool radar).
- Mermaid syntax errors only show when rendered; a render check belongs in `npm run check` once there are
  enough diagrams to justify the dependency.
