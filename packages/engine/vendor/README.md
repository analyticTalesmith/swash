# Vendored engine code

`themeworks/` is a copy of the parts of the ThemeWorks engine these tools need, taken from ThemeWorks
commit `4a7aa7b` (MIT licence, same author). Only the import closure of the wired tools was copied, with
the `@/` path alias rewritten to relative imports. Nothing else was changed.

The color names in `src/lib/data/` are not ThemeWorks' own: both files are copied from `color-name-list` 14.36.0 (MIT,
David Aerne), whose notice is beside them and in `plugin/THIRD-PARTY-NOTICES.md`. Update all of them together.

Treat it as third-party code: wrap it in `src/tools/`, and don't edit it in place. To update it, re-run the
closure copy from a newer ThemeWorks commit and record the commit here.

The type-scale tool is ported from Prism (`src/logic/generators/typeScale.ts`, commit `e84c223`, MIT).
