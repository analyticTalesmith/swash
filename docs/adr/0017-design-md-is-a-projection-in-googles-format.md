# 0017: DESIGN.md is written in Google's format, as a projection that points to design/

**Status:** accepted, 2026-12-14 (owner, accepting this record; the owner had asked earlier for one source of
truth, with DESIGN.md pointing to it).

## Context

Stories B.6 and E.4 and the owner's ask of 2026-12-14 need Swash to write and read a DESIGN.md. The name now
means one thing to users and tools: Google Labs' open DESIGN.md format, YAML tokens
plus ten prose sections in a fixed order, with `@`-references to other files and a published linter that also
exports Tailwind and DTCG. Claude Code, Cursor, Gemini CLI and Stitch read it. The format is **alpha**, with
changes expected.

Swash already keeps the system in `design/`: DTCG token files, component entries, contracts, rules, reasons and
brand notes, with the CSS, Tailwind and shadcn maps and the token and component maps generated from them by the
`project` tool. Prism found a 79 KB DESIGN.md went unread, and that a short map by job lifted role-correct colour
use. Real DESIGN.md files run 23 to 35 KB, and leave out states, keyboard
behaviour, focus and reasons.

## Options

- **Do nothing.** No DESIGN.md. Tools that look for one find nothing, and users who have one get no help.
- **A Swash-only DESIGN.md**, a short index in our own shape (Prism's plan). Easy to keep, but no other tool
  reads it as a design system, and users expect Google's format.
- **DESIGN.md as the source,** authored in Google's format with `design/` derived from it. One file to edit,
  but the format cannot hold states, contracts or reasons, it is alpha, and every check and tool would move onto
  it.
- **Google's format as a projection of `design/`.** `design/` stays the one source; DESIGN.md is generated
  from it and points back into it.

## Decision

The last option.

1. **`design/` is the one source of truth.** DESIGN.md never holds a fact `design/` does not.
2. **The `project` tool writes `DESIGN.md` at the repo root,** in Google's format, as a generated file with
   the header, checked for staleness like the CSS. Tokens go in the front matter in Google's schema. Each of
   the ten sections is short, says what matters in a few lines, and links with `@`-references to the file that
   holds the detail: the token and component maps, each component entry, the rules and reasons, the brand
   notes. The aim is under about 8 KB.
3. **It passes Google's linter.** The version written is pinned in the file (`version: alpha` today); a test
   runs the published linter against a generated file, so a spec change shows up as a red test, not a broken
   user repo.
4. **A hand-written DESIGN.md is never overwritten.** Reading one in, and handing it over to Swash with the
   person's yes, is a later change.

## Consequences

- Any tool that reads DESIGN.md gets the system, and Google's command line can export from it; Swash's own
  projection stays the source of the CSS and Tailwind.
- One change builds the writer, a later one the reader.
- The linter is a new **dev** dependency (`@google/design.md`, Apache-2.0, maintained by Google Labs, about
  30,000 stars), used in tests only, never shipped in the plugin. Without it there is no way to know our file
  still conforms.
- **Cost accepted:** an alpha format can change under us; each change is a follow-up card. A file at the repo
  root is written outside `design/`, so the header and the never-overwrite rule matter.

## How we'd know it was wrong

- Google's linter rejects our generated file after a spec change, more than once in a quarter.
- A plugin run shows Claude reading DESIGN.md and stopping there, building worse than from the maps alone
  (measured by the eval of requests reaching the right stage).
- **Revisit when:** the format leaves alpha, or a year from now.
