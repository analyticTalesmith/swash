# Changelog

## 0.1.2

- **Words in an SVG are checked for contrast properly.** They are judged by the color they are drawn in and the shape beneath
  them, or marked "not judged" with a reason when that can't be known, such as over a gradient. A design that passed before
  may now show real contrast problems.
- Image exports no longer hang with a browser that does not answer, such as an unpacked developer build of Chromium on
  Linux. They try the next browser or stop with a reason. **Changed:** they no longer read `$BROWSER`; name a browser with
  `SWASH_BROWSER` or `--browser`, as for decks and films.
- `check`, `verify` and `board` work in a project whose generated files have Swash's earlier CSS names. The files are reported
  as out of date and replaced the next time Swash writes them.
- `validate-design` says so when it found nothing to validate.
- `apply` takes a new component together with its sample.
- The PowerPoint export's `image-size` package moves to a version without a known security warning.

## 0.1.1

- **A page is only called clean when Swash rendered it.** In 0.1.0 the `verify` tool took results handed to it in place of
  looking at the page, so a page with text too pale to read could come back clean. It now renders the page whenever a
  browser can start. When none can, the result is never clean, and it says Swash did not render the page.
- `apply` says what it guarantees: a failed write is undone, but a process stopped partway can leave some files written.
- The license notice for the color names that ship with the plugin ([color-name-list](https://github.com/meodai/color-names),
  MIT) was missing and is now in [plugin/THIRD-PARTY-NOTICES.md](plugin/THIRD-PARTY-NOTICES.md). The licenses of the two fonts the
  tests use are beside them.
- The docs mark what is planned but not built, and the README says to use Swash in projects you trust.

## 0.1.0

The first release: the Swash plugin for Claude Code, running on your own computer with no Swash account.

What you can do with it:

- Ask for a design in plain words. Claude settles who it is for, what it must say and what success looks like
  before choosing a look, and keeps that in your project.
- Build web pages, app screens and dashboards in your project's own framework and libraries.
- Get a design system or brand kit, or have your existing theme and components read into one.
- Compare layouts and styled directions, and choose.
- Make slide decks (PDF and editable PowerPoint), social images and carousels, posters and flyers, email
  pictures, explainer images, publications (PDF), logos, site icons and link previews, printed pieces such as
  cards and packaging, and short films and GIFs.
- Mark up the work on a review page, compare versions, play with sliders, ask for other ways to do a part and go
  back to an earlier version.
- Check designs for contrast, text size, touch targets, overflow and drift from your design system, and set up
  guards in your own lint, tests and CI.

Needs Node 24 or later, and Microsoft Edge or Google Chrome for rendered checks and
exports. Used on Windows with Microsoft Edge; its tests also pass on Linux with Google Chrome. The [README](README.md#limits-in-01) lists the other limits.
