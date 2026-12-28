# 0024: Swash names what it writes into a project as Swash

**Status:** accepted, 2026-12-22 (owner, approving the rename of Prism's names to Swash).

## Context

Swash's local half came from Prism (ADR 0009), and it kept Prism's names in everything it writes into a person's
project and pages:

- the settings file `design/prism.json`;
- the attributes on artifacts: `data-prism-id`, `-sample`, `-needs`, `-placeholder`, `-component`, `-tokens`
  and `-review-*`;
- `$extensions.prism` in token files;
- the class names and CSS variables of the board, kit and review pages (`prism-tune-*`, `--prism-board-*`), and
  the page script's `window.__prism`;
- visible text such as "Prism review notes for".

These are formats other people's projects will hold. Renaming them after the first public version breaks every
project that adopted them, so the choice is cheap only now. Prism is also a separate plugin with its own
`design/prism.json`; a project that has used both can't tell whose file it is.

## Options

- **Keep the Prism names.** No work, but a public Swash writes another product's name into people's projects and
  shares a file with it.
- **Rename to Swash, read both names.** Old projects keep working, but every reader carries two names for good.
- **Rename to Swash, no fallback, with a notice.** One name in the code. A project that still has the old file or
  attributes is told once, with the exact rename to make.

## Decision

The third option. Everything Swash writes into a project or a page is named `swash`: `design/swash.json`,
`data-swash-*`, `$extensions.swash`, `swash-*` classes and variables, `window.__swash`, and "Swash" in visible text.
When a project has `design/prism.json` and no `design/swash.json`, or artifacts with `data-prism-*` attributes,
the tools say so once, with the rename to make, and don't read the old names.

Where the code came from stays true and keeps its name: `docs/sources.md`, `sources.yaml` and provenance notes
still say Prism.

## Consequences

- Before release there are no outside users; the projects already using Swash are the owner's own, and the notice
  tells them what to rename.
- Swash and Prism no longer share a file in a project that has used both.
- The glossary's settings file and placeholder entries change with the card.
- **Revisit if** people adopt a release with the old names, which would need a reader for both.
