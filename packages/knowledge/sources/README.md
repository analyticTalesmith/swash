# Sources register

Where each library entry's knowledge came from ([ADR 0012](../../../docs/adr/0012-library-content-is-original-synthesis.md)).
One file per entry, in the entry's corpus folder: `<kind folder>/<entry id>.yaml`, for example
`ux/tree-view.yaml` for `corpus/ux/tree-view.md`.

**Aesthetics need none** ([ADR 0013](../../../docs/adr/0013-aesthetics-are-our-own-design-synthesis.md)): an
aesthetic is our own design synthesis, and the check passes it without a register. An aesthetic that still has
one is compared with it. **Sectors need none either**
([ADR 0014](../../../docs/adr/0014-sectors-say-how-far-an-aesthetic-goes.md)).

```yaml
sources:
  - id: aria-tree-pattern # lowercase letters, digits, ".", "_" or "-"; the same id means the same source everywhere
    url: https://example.com/tree-pattern
    title: Tree view pattern
    licence: quote # quote (reuse with attribution allowed) or facts-only
    read: 2026-12-11
    informed: keyboard model and focus rules
```

Search returns only each source's id, title and URL; the licence, the date read and what each source informed
stay here.

## The originality check

`node tools/originality-check.mjs [--changed | --all | --paths <dir>...] [--fetch]` checks entries against
cached copies of their sources. `npm run library:check` (part of `npm run check`) checks the entries, registers
and folder prose changed since the branch left `main`; `--all` checks every entry and every file in the listed folders (the release sweep); `--paths plugin/skills
docs` checks every file under those folders. The folders are listed in
`tools/originality-check/folders.mjs`: the private repo's two folders of notes and spikes, `plugin/skills/`, `plugin/README.md`, the
design package's data and rules, the checks' detector data, `docs/` and `specs/`.

- **Folder registers** (a `sources.yaml` in each listed folder): it covers every prose file (`.md`, `.txt`,
  `.html`) below it, and any other type it opts into (the deepest register governs a file and its `extensions` are its own, not inherited) with `extensions: [".ts"]` (data and rules files), until a deeper `sources.yaml` takes over. It lists sources in the format above (one is
  enough: a spike is often written from a single guide), or says `own: true` for our own work, drawn from no
  outside source. Prose with no register above it is refused; code and data are not read unless a register opts them in.
- **Cache:** `.cache/sources/<source id>.txt`, git-ignored and never committed. `--fetch` fills it from the
  registered URLs, honouring robots.txt, giving up on a request after 20 s, and not following a redirect to
  another host. When a site refuses, save the page's text there by hand.
- **Refused:** fewer than two sources; a run of 8 or more words shared with a source (after case, punctuation
  and whitespace are normalised; runs made only of common words don't count); a quote attributed to a
  facts-only source, or of 15 words or more; a register for an entry that doesn't exist, or one that doesn't
  parse.
- **A short quote** is allowed from a `quote` source: in double quotes, followed by the source's id, as in
  `"…" (aria-tree-pattern)`.
- **Not checked:** an entry whose sources aren't all cached is listed as not checked, with the missing ids, and
  never counted as passing. The run fails only on a refusal.
