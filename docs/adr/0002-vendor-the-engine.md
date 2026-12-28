# 0002: Vendor the ThemeWorks engine rather than rewrite it

**Status:** accepted, 2026-12-08

## Context
The colour, contrast and scale engines already exist in ThemeWorks, with years of tuning. ThemeWorks is a
local app with a path alias and a lot of code this service doesn't need.

## Decision
Copy only the import closure of the wired tools into `packages/engine/vendor/themeworks` (92 files), with the
`@/` alias rewritten. Treat it as third-party code: wrap it in `src/tools/`, don't edit it in place, and record
every unavoidable patch in `vendor/PATCHES.md` with a regression test.

## Consequences
- Fast start, with tested engines.
- Type-checking the vendored code against current culori types, plus property tests, found three real bugs on
  day one (see `vendor/PATCHES.md`). The worst reported **black on white as 1:1** for any colour that wasn't
  hex. Each patch has a regression test and goes back upstream.
- Updating means re-running the closure copy from a newer commit, then re-applying any patch not yet upstream.
