# 0010: Design quality comes from routed, structured context and checks in code

**Status:** accepted, 2026-12-10 (owner decision in chat, after the 2026-12-09/10 spikes); point 4's "owner tells" amended by [ADR 0016](0016-named-defaults-need-a-reason.md)

## Context

Before committing the pattern library's design, the owner ran single-variable spikes outside the repo. Each
compared plain Claude with plain Claude plus one mechanism. A combined spike then compared plain Claude, Prism's
levers alone, and the full stack. A last spike tested a concept-blending module.

All of them used Sonnet, blind owner picks, measures written before the runs, and about $31 of
API-equivalent spend. The write-up, the measured results and the spike folders
are kept in the private repo.

**What they showed:**
- **Plain Claude already looks good, but converges.** 10 of 12 plain pages took the same common structure.
- **What helped was structured knowledge chosen by code:**
  - a structure skeleton picked by seed: 3× the structural variety, preferred or tied 5 of 6
  - a chart-form table chosen by data relationship: 0/12 wrong forms vs 4/12 on ambiguous briefs
  - a storytelling runbook by deck type: preferred 2 of 3
  - a taste ledger computed from the owner's keeps and drops: preferred 4 of 6
  - a facet recipe: domain norms 26/26 vs 20/26
- **Checks in code found what models miss.** A third of chart pages crashed and drew nothing, in every arm.
  Near-miss alignment had 94% held-out recall.
- **These did not pay:** a visual alignment overlay, an outline-approval gate, self-critique for taste, a "three
  ideas then build" step, and a concept-blending procedure. The blending procedure lost to plain Claude 0–3
  with 1 tie, once the brief named the brand feel.
- **Combined, against plain Claude:**
  - defects 66 vs 185, tells 0 vs 26, crashes 0 vs 1, structural variety 1.8×
  - owner first or tied first on 7 of 8 briefs, but above plain on only 4, against a pre-set bar of 6
  - about 2.7× the cost per page

## Decision

1. **Route, then compose.** Code reads the brief's medium and screen type and loads a thin skill for that
   medium, composed from shared modules written once (floors, figure chooser, storytelling arcs, checks).
   - Mediums: web page, app screen, deck, social image, document, email.
   - Screen types are many. For example: landing, pricing, article, blog index, product listing, docs, search
     results, checkout, dashboard, data-dense table, list-detail, settings, onboarding, empty states, talk deck,
     read-alone deck.
   - There is no single super-prompt.
2. **Knowledge goes in the library, procedures go in skills, checks go in code, and taste stays with the
   person.**
   - **Screen-type guides** are the library's page, layout, app and media patterns. Each one describes how the
     screen works for the person's mind, not how it looks:
     - the job to be done and the decisions the screen supports
     - the context of use (glance or study, frequency, stress, device, expertise)
     - what the user already knows (mental model, conventions, vocabulary)
     - the information hierarchy (first glance, second look, on demand)
     - cognitive load (what competes, chunking, recognising rather than recalling, the density that suits these
       users)
     - flows and states
     - the reading pattern
     - **room for expression,** set by the job and audience
     - observable **success and failure**, and common AI mistakes
   - Skeletons, chart-form defaults and storytelling arcs hang off the guide.
   - The aesthetic stays a separate facet: **the job sets how far the aesthetic may go.** An ops dashboard is
     restrained. A children's museum site can be wild, and still serves exploring, big targets and visit
     information.
   - Concept inventories that describe aesthetics are not built; they duplicate the old aesthetic lenses.
3. **The brief carries the brand feel, subject, medium, screen type and domain.** The spikes showed these
   inputs do more than any creativity procedure.
4. **Every build gets one render-and-fix pass** with located findings from code checks: floors, owner tells,
   crash or empty chart, near-miss alignment, deck checks.
5. **What Swash promises:** correctness, consistency, fit to the domain, and variety across builds. It is rarely
   worse-looking than Claude alone. It does not promise a large looks gain over Claude alone, because the evidence
   doesn't support one yet.
6. **Not built now:** concept inventories and the blend module, alignment overlays, outline gates as a quality
   lever, and model self-critique for taste.

## Consequences

**Story map:** draft 4 adds these stories:
- routing to medium and screen type (C.7)
- seeded skeletons (C.2)
- chart forms by relationship (E.5)
- storytelling arcs for decks (E.6)
- icons from an open set (E.7)
- the taste ledger (D.6)
- the crash and alignment checks and one fix pass (G.8–G.10)

**Vision:** the "Looks designed" measure becomes "rarely worse, and preferred more often than not". The case for
Swash rests on correctness, consistency and variety.

**Library:** the facet recipe goes ahead for correctness (domain norms). Its claim on taste remains open.

**Cost:** each build makes two calls, the build and one fix pass, and both run on the user's Claude.

## What would show this wrong

- A second owner-judged round, or a second rater, finds the full stack loses to plain Claude on looks.
- A new model makes the checks find nothing, so the fix pass adds cost without value.
- Owner picks among offered blend candidates (not seeded) clearly beat plain Claude. That would reopen the
  blend module as a design-board feature.
