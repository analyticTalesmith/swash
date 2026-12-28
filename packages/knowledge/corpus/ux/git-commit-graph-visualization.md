---
id: git-commit-graph-visualization
name: Git Commit-Graph Visualization
summary: Branch and merge graph rendering for commits.
scope: component
appliesTo:
  - git
  - commit graph
  - commit-graph
  - git graph
  - branch
  - merge
  - DAG
  - directed acyclic graph
  - lane
  - topological order
  - crossing
  - edge crossing
  - colour
  - colorblind
  - GitKraken
  - GitLens
requirements:
  - id: topological-generation-order
    rule: "Render commits in topological (generation) order: a commit must never appear above (before) any commit it depends on, and commits belonging to one line of history must render together rather than interleaved row-by-row with an unrelated parallel branch. This is the structural invariant a commit-graph renderer must satisfy before any lane, colour, or crossing decision is even meaningful — without it, the result is a commit list with decorative lines, not a readable graph."
    when: Any renderer laying out commits as a branch/merge DAG (not a flat chronological list).
  - id: crossing-minimization-heuristic-not-exact
    rule: Reuse lanes/columns and compact concurrent branches to reduce visual edge crossings, but do not build or evaluate the renderer on the assumption that a perfectly crossing-free or provably-minimal layout is achievable for an arbitrary repository's branch/merge topology — that problem is computationally intractable in the general case. An approximate, heuristic-based layout is the correct and expected engineering outcome, not a shortfall to keep optimizing away.
    when: Any commit-graph layout with concurrent branches and merges (more than a single linear lane).
  - id: lane-color-perceptual-colorblind-safe
    rule: Assign each branch lane a colour from a perceptually-uniform palette tuned so no single lane colour visually dominates the graph and adjacent/concurrent lanes stay distinguishable from each other, with the current-branch (HEAD) and upstream-tracking colours specifically separated by brightness rather than saturation so the distinction survives common color-vision deficiencies. This is a distinct problem from a chart's categorical-series palette because a commit graph routinely exceeds 8 concurrent lanes and a lane colour's job is path-tracing continuity down dozens of rows, not differentiating items in a legend.
    when: Any commit graph with 2+ concurrent branch lanes rendered simultaneously.
  - id: branch-highlight-scoped-to-lane-and-merge-base
    rule: When a user selects or focuses a specific branch, scope the resulting highlight exactly to that branch's own lane, terminating precisely at the commit where that branch's history merges into (or diverges from) its parent — never a graph-wide highlight state, and never a highlight that bleeds past the merge point into shared ancestor history the user did not select. This is the DAG-topology-aware analogue of a chart's legend-click-toggle, but the highlight's extent is itself derived from the DAG's own merge-base topology, not a flat on/off state.
    when: Any commit graph where selecting or focusing a branch triggers a visual highlight or dim-the-rest state.
defining:
  - topological-generation-order
  - crossing-minimization-heuristic-not-exact
  - lane-color-perceptual-colorblind-safe
  - branch-highlight-scoped-to-lane-and-merge-base
fitsPages:
  - dashboard
  - app
avoidPages:
  - landing
  - marketing
---

## About

A commit graph can have many concurrent lanes and must make branch and merge relationships readable.
