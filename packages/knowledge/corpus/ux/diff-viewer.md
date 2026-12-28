---
id: diff-viewer
name: Diff Viewer (Side-by-Side / Unified)
summary: "Line-level change rendering for two versions of text/code, with unified and split views."
scope: component
appliesTo:
  - diff viewer
  - diff
  - unified diff
  - split diff
  - side-by-side diff
  - side by side
  - gutter
  - line numbers
  - git diff
  - pull request diff
  - code review diff
  - added lines
  - removed lines
  - word diff
  - context lines
  - large diff
  - collapsed diff
  - react-diff-view
requirements:
  - id: unified-split-toggle-sticky-preference
    rule: Offer both a unified view (single column, added/removed lines interleaved) and a split/side-by-side view (old version left, new version right) via an explicit toggle, and persist the user's last-used choice as the default for their next diff rather than resetting to a fixed default every time.
    when: Any diff viewer rendering a change between two versions of text/code.
  - id: added-removed-line-color-coding
    rule: Render added and removed lines with distinct, consistent background colours — green for additions and red for deletions is the converged default — and keep the mapping user-configurable rather than hardcoded, so it can be adapted for colorblind-safe or dark-theme palettes.
    when: Any diff viewer's line-level rendering of an addition or deletion.
  - id: dual-line-number-gutter
    rule: Show each line's position in both the old and new file in the gutter — two numbering columns in split view (old-file column, new-file column), a single dual-purpose gutter in unified view — so a reader can trace a line back to its position in either version, not just a running count of the rendered diff.
    when: Any diff viewer, regardless of unified/split mode.
  - id: incremental-context-expansion
    rule: Collapse unchanged regions beyond a small context window by default, but make expansion incremental and click-driven — an unfold affordance in the gutter reveals a few more lines per click, repeatable until the whole file is visible — rather than forcing a binary choice between a fixed context window and showing the entire file.
    when: Any diff viewer rendering a change that has unchanged regions larger than the default context window.
  - id: word-level-diff-highlighting
    rule: When a line is edited rather than wholly added/removed, highlight only the specific changed word or character run within that line at a stronger visual weight than the line's own added/removed background — otherwise a one-word edit inside a long line reads as if the entire line changed, which is misleading for review.
    when: Any diff viewer rendering a line that was modified in place (not purely added or purely removed).
  - id: large-diff-deferred-render
    rule: A diff whose size exceeds a threshold (or that matches a generated-file marker, e.g. a lockfile) must not render its full line-by-line content automatically. Show a collapsed placeholder with an explicit load action and a stated reason instead of silently truncating, freezing the page, or forcing the user to scroll past thousands of unreviewable lines.
    when: Any diff viewer rendering a file whose change size exceeds a configured or platform-default threshold.
defining:
  - unified-split-toggle-sticky-preference
  - added-removed-line-color-coding
  - dual-line-number-gutter
  - incremental-context-expansion
  - word-level-diff-highlighting
  - large-diff-deferred-render
fitsPages:
  - app
avoidPages:
  - landing
  - marketing
---

## About

A diff viewer presents added and removed lines, collapsible context, and word-level changes in unified or split views.
