# Design knowledge corpus

Copied from Prism's `data/knowledge` (commit `e84c223`, MIT, same author). Six kinds, one folder each:
aesthetics, lenses, media, registers, sectors and ux. Sectors and aesthetics are our own synthesis (ADR 0013,
0014). Each file is Markdown with YAML front matter.

The search index is built from these files when the server starts, so search makes no database calls.
