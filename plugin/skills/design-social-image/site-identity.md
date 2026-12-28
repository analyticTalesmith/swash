# Site icons and link previews

**The goal:** a site that looks finished in a tab, on a home screen and in a chat, with the files and tags in the
person's own project.

**What to read:** the `site-identity` medium with `knowledge-get`, and this file. On a site that exists, skip the start
skill's stages: its pages are the brief. The [social image steps](SKILL.md) are for the link picture only, from
"Build the page" on; the icon needs none. Write the reasons note before the first file.

**Look at the project first:** its logo in `design/brand/`, the icons and tags it has, where its framework keeps them, and
its public address (ask when no file says). What works stays. Make what was asked for, and name what is missing.

## The icon

Two square SVGs in `design/brand/`, with letters as shapes (`outline.mjs`, as the
[logo skill](../design-logo/SKILL.md) says):

- **`icon-small.svg`, drawn for 16 px.** Draw the logo's short form again with fewer, heavier parts on a 16 unit grid.
  With no logo, take the shape from what the site is. It has to hold on a light and a dark strip: give it its own
  ground, or colors that stand on both.
- **`icon-home.svg`, for home screens.** Solid color to every edge, square corners, the mark inside the centered
  circle the medium names.

Try two or three that work in different ways, side by side at 16 px with `look.mjs`. Then:

`node "${CLAUDE_PLUGIN_ROOT}/scripts/export-image.mjs" --icons design/brand/icon-small.svg --home design/brand/icon-home.svg --out design/work/<id>/icons`

## The link picture

Its own `design/work/<id>/` page (`medium` `site-identity`, `canvas` `link-preview`). Write the page's title and
description first, then what the picture adds that neither says; where the thing itself is the reason to click, that
is what it shows. Screen type tokens are too small here: multiply them by one factor, `calc(var(--title-size) * 2)`, not by `zoom`, which
the thumbnail check doesn't read. For many pages, build one design with a section per page, each shown by its
`#fragment` and exported by its own `--shot`; or, where the framework can draw one from each title (Next.js has
`opengraph-image`), build it there and try the longest and the shortest.

Read the file's size: past 600 KB WhatsApp shows no picture. Use fewer colors or less grain, or save a JPEG with a tool
the project has.

## See both in place

Copy [`in-place.html`](in-place.html) to `design/work/<id>/`, once for each picture, set the values at the top of its
script, and export it: `--shot seen=1040x660`. Open the PNG and ask: do I find the tab without reading? Covering the
picture, what do I no longer know? Is anything that matters cut off? Fix and look again.

## Wire it in

Follow "Icons and shared links" in the [build skill](../design-build/SKILL.md#icons-and-shared-links). Give the
person both pictures of it in place, where the files went, what was not tried (no preview was fetched by a real
platform), and how to refresh a place that keeps an old picture.
