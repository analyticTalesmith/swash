# The Swash plugin

Swash's first release, all on your machine ([ADR 0011](../docs/adr/0011-the-plugin-lives-in-this-repo.md),
[ADR 0015](../docs/adr/0015-local-first-modular-monolith.md),
[ADR 0021](../docs/adr/0021-the-first-release-is-the-local-plugin.md)): skills and scripts that read and
write your repo (`design/`), and the `swash-local` MCP server, which serves every Swash tool, the checks, the
generators and the pattern library, over standard input and output, and listens on this computer only while a session has
the review page open. It needs no account and no network to design,
and it never sends your files anywhere. The plugin declares no other connector; a hosted service is planned for
later (R2), and `SWASH_SERVER_URL` means nothing to the plugin.

## Requirements

`swash-local` runs with `node` from your PATH: Node 24 or later. The plugin carries only Swash's own compiled code;
its outside packages are listed at exact versions in `package.json`, with `package-lock.json` beside it, and Claude
Code installs them from npm when it installs the plugin (no install scripts run). Each comes to you from npm under
its own licence, and `npm run plugin:check` refuses one whose licence is copyleft or unknown (ADR 0021). Claude Code's native installer doesn't bring
Node, so install it if `node --version` fails or is older; without it the `swash-local` server and the quick
check (`scripts/design-check.mjs`) fail to start, and the skills still work.

The `verify` tool renders pages in a browser already on your machine: Microsoft Edge or Google Chrome (or
Playwright's Chromium, if it is already there). It drives it with your project's own `playwright` or `playwright-core` when the project has one, and
otherwise with the plugin's own `playwright-core`, so a project that isn't a Node project needs nothing added
([ADR 0023](../docs/adr/0023-the-plugin-renders-with-its-own-playwright-core.md)). No browser is downloaded. With
no Edge or Chrome, `verify` says to install one.

## Install for development

From the repo root, in Claude Code:

```sh
claude plugin marketplace add ./
claude plugin install swash@swash
```

## What is in it

- `.mcp.json`: the one MCP server, `swash-local`, run with `node` from `dist/` in the folder Claude Code starts
  it in. `npm run plugin:check` refuses a connector by address (ADR 0021).
- `package.json` and `package-lock.json`: the outside packages the compiled files import, pinned (see
  Requirements). `node_modules/` is installed by Claude Code and never committed.
- `dist/swash-local.js`: the local server, compiled from `apps/local` with Swash's own packages, the knowledge
  corpus and the shipped rule records inside it, and its outside packages imported from `node_modules/`. With no arguments it serves MCP over stdio; `node dist/swash-local.js <tool>
--input '<json>'` runs one tool from the command line. Don't edit it: see "The local server's build" below.

- `skills/`: the design stages, one skill each (from Prism's staged skills, merged with Swash's; see "The
  skills" below).
- `scripts/package-check.mjs`: checks a design package (run by Node).
- `scripts/export-deck.mjs`: prints a deck as a PDF with the installed Edge or Chrome, one slide per page, and
  writes an editable PowerPoint file beside it (run by Node; the `design-deck` skill runs it). The `.pptx` has one
  slide per slide, the deck's fonts and colours as its theme, text as editable text, notes as speaker notes, and a
  slide with no native form (an inline figure, a transform) as a picture, named in the report it prints. It reads
  the deck with `scripts/lib/deck-model.js` and writes the file with `dist/deck-pptx.js` (which imports pptxgenjs,
  [ADR 0018](../docs/adr/0018-editable-powerpoint-export-with-pptxgenjs.md)). Opening the file in PowerPoint,
  Keynote and Google Slides is checked by hand.
- `skills/design-deck/present.js`: the deck's script, which the skill has a deck carry as it is: paging, present
  mode at `#present` (one slide full screen, builds by key, the slide number) and a speaker view with the notes
  and the next slide.
- `scripts/export-image.mjs`: exports the inline `<svg>` images of a page as SVG and PNG, the PNG drawn by an
  installed Chrome or Edge, driven by `scripts/lib/devtools.mjs` (`--browser` or `SWASH_BROWSER` names one; run by
  Node; the `design-explainer` skill uses it, and any later image skill can). With
  `--shot name=WxH[#fragment]` it instead draws the page itself at a window size into a PNG each, which the
  `design-social-image` skill uses for each canvas and carousel frame. With `--icons` and `--home` it writes a site's
  icon files (`scripts/lib/icon-files.mjs`) from two square SVGs: `favicon.ico`, `favicon.svg`, `apple-touch-icon.png`,
  `icon-192.png` and `icon-512.png`.
- `scripts/export-video.mjs`: makes the film a video's `plan.json` describes (run by Node; the `design-video` skill
  runs it): an MP4 at the size asked for with a cover still, a GIF and its still with `--gif`, or with `--look` a picture of each move
  to judge it by. An installed Chrome or Edge draws every picture, driven by `scripts/lib/devtools.mjs`, with
  `dist/film.js`, the same player the review page and `verify` use. An ffmpeg already on the PATH encodes them; without
  it the browser records the MP4, and a GIF or the person's own sound is refused with where to get ffmpeg. Swash never
  installs it (`specs/features/designs-that-move.feature`).
- `scripts/look.mjs`: the look step for a picture Claude draws: checks an SVG is well formed XML, then draws it with
  the installed Chrome or Edge at each `--size label=WxH`, side by side and labeled on one PNG (several pictures in a row for each size, on white or `--ground`), and prints its path
  (run by Node, drawing as `export-image.mjs` does; the skills that make a picture use it, as
  the `pictures` entry says). `--fonts <fonts.css>` sets the picture inline under a stylesheet of `@font-face`
  rules, so its text is drawn in the faces the work uses.
- `scripts/outline.mjs`: turns a logo's live SVG text into path shapes with the installed Chrome or Edge, so it needs
  no font to be drawn (run by Node; the `design-logo` skill uses it). No font library: text under a 3D transform is
  printed to PDF as outlines, which are read back through `scripts/lib/browser-pdf.mjs`. Each `<text>` comes out in one
  color, and it has been run on Windows with Edge only.
- `scripts/figure-pdf.mjs`: turns an SVG figure into a one-page vector PDF at its own size for a LaTeX build,
  printed by the installed Chrome or Edge through `scripts/lib/browser-pdf.mjs`, with `--fonts` as above. The
  `design-publication` skill runs it.
- `scripts/pdf-pages.mjs`: renders each page of a PDF to a PNG and lays them out as spreads on one sheet of
  thumbnails, with `pdftoppm` or `mutool` found on the PATH (it names what to install when neither is) and the
  browser for the sheet. The `design-publication` skill runs it to look at the pages.
- `scripts/export-publication.mjs`: prints a publication to a PDF at the trim its source sets, and prints one line of JSON (path, page count, trim in inches, engine). An HTML source is printed by the installed Chrome or Edge through `scripts/lib/browser-pdf.mjs`; a `.tex` source is built with `latexmk` or another TeX engine found on the PATH, never required: with none the script says what to install and offers the HTML route, and a failed build reports the engine's first error and line (joining the lines TeX breaks at 79 characters) and leaves the last good PDF as it was. An index style the source names through `imakeidx` is passed to the indexer. `--impose` (TeX route only) also writes a booklet PDF, and `--fragment <id>` (HTML only) prints the page as it stands at that address, such as a box with its cuts and folds showing. The `design-publication` skill runs it, and `design-social-image` for anything on paper.
- `scripts/design-check.mjs`: writes the quick check as one script, culori's browser build from `node_modules/`
  and then `design-check.js`, to the system's temporary folder and prints its path (run by Node, with
  `dist/page-libraries.js`, the helper the server uses too). The skills run it, then paste that file.
- `scripts/design-check.js`: a quick check of a rendered page (contrast, text size, text that collides or is
  cut off, a heading with nothing under it, a chart that draws no marks, an edge a few pixels off a line others
  share, touch targets, line length, and as advice a container whose rounded corners don't fit what it holds). A page that threw on load shows only if a runner recorded its errors before
  the page's scripts ran, in `window.__swashPageErrors` (the tests do; Swash opens no page itself to run the check).
  In the browser Claude opens, nothing can run before load, so the skills tell Claude to read the console for errors
  as well; an empty chart is the other sign. It is a plain browser script, not a
  Node one: Claude pastes it into its own browser on the open page at each width and reads the findings. With
  no browser, nothing is rendered and Claude says so. It is built from `@swash/checks` (`npm run build:local`), so it runs the same
  detectors as the `verify` tool; don't edit it by hand.
- `dist/swash-tune.js`: the tune panel's page script, built from `@swash/surfaces` with the local server. The
  server reads it from beside itself and writes it inline into the brand kit, tune and review pages the `board`
  tool makes, after culori's browser build from `node_modules/`, so those pages open from disk with no request.
  Don't edit it by hand.
- `test/fixtures/design-build/`: the theme, signature components and page one real `design-build` run wrote
  in a copy of `examples/sample-app`, kept as the record its scenario checks
  (`specs/features/build-a-page.feature`). Nothing at run time reads it.
- `test/fixtures/design-explainer/`: the pages two real `design-explainer` runs wrote (an infographic and a system
  diagram), kept as the record their scenarios check (`specs/features/design-an-explainer-image.feature`). Nothing
  at run time reads it.
- `test/fixtures/design-stages/`: the design folder and the built page one real run of the stage skills wrote,
  from the brief to one revision, on a web app in a copy of `examples/sample-app`, kept as the record its scenario
  checks (`specs/features/design-in-stages.feature`). Nothing at run time reads it.
- `test/fixtures/design-social-image/`: the design folders of two real `design-social-image` runs, an announcement at
  every canvas of the medium and a three-frame carousel, kept as the record their scenarios check
  (`specs/features/build-a-social-image.feature`). Nothing at run time reads it.
- `test/fixtures/design-deck/`: the design folders of two real `design-deck` runs, a pitch for a talk and a report
  read alone, kept as the record their scenarios check (`specs/features/build-a-deck.feature`). Nothing at run
  time reads it.

## The skills

`design-start` runs a request that asks for a result. It understands first: with no brief, the brief settles the
goal and message, the audience, how they will meet the design and observable success, or writes each as a stated
assumption, before any look is chosen; with a brief, it reads it and asks only about what it does not cover
(`specs/features/understand-before-designing.feature`). In the same message it asks for anything the person likes
or can't stand, and the brief keeps each as `likes` or `dislikes` with what about it. The brief also records the
stakes (`sketch`, `product` or `brand`), and they set how far the design goes: a sketch is confirmed in one
message, and at the higher levels the person makes the calls that shape the design (direction, type, color
strategy, density, the first screen), each with its options and trade-offs and recorded as a decision note. It also
settles whether the design is built on one idea or is plain, and how loud; `design-start/idea.md` says how an idea
is found, with the `generate` tool's `combinations` generator dealing what the idea can vary
(`specs/features/find-an-idea.feature`).
Then it names the outcome, plans the stages the project still needs from what `design/` holds, shows the plan in one
list and runs it, stopping for the person only to accept the brief, accept the system, choose the idea (at `product`
or `brand` stakes) and pick an aesthetic, a layout or a direction. After the brief, the order follows the person:
one who wants to choose the look first gets an aesthetic shortlist in words, and an aesthetic already chosen turns
the directions into strengths of it. Options are labeled and shown side by side, on the board even before a system
exists (`specs/features/stages-follow-the-person.feature`). The artifact format in
`design-start/artifacts.md` also holds the decision note and `design/reasons.md`; the component entry, interface contract
and user flow formats are in `design-document/formats.md`, and the feedback note's in `design-revise/formats.md`. When the person asks for no stops it takes its
recommendation, leaves the system as an unaccepted proposal in `design/work/`, labels the result a draft and lists
every choice it made. Every run ends with the medium's checks, one render-and-fix pass and what was not checked
(`specs/features/one-run.feature`), and reads back the brief's goal, audience and success. With no outcome named, it
offers the stages and the person picks. Each stage leaves files in `design/` the next one reads, and nothing moves
into the living system without the person's yes.

**A video** with a plan is on that page too: its outline in words, its frames and the moves between them played for the times in the plan (a plain cut where a move isn't made yet),
and controls for their times and order. Nothing plays by itself, and what the person changed leaves with Save or Send
(`specs/features/plan-a-video.feature`).

**One page to review it all.** The `board` tool also writes `design/board/review.html`, opened from disk: sets of
options waiting for a choice, then the pages listed in `design/swash.json`, then components and finished decks, then
the brand kit. The person flips
between them, pins notes, marks the option to go with, and sends it all at once (from disk, saves it) into
`design/feedback/inbox/`. A page with a
`url` is drawn by a browser (Playwright, as `verify` renders), so its server has to be running when the board is
written (`specs/features/review-page.feature`).

**History.** Each time it runs, `board` keeps what it shows of each listed page in `design/history/`: the page's
files, a picture at laptop and phone width and the notes given on it. A new version starts when the page changes after
the person has said something about it. History on the review page lists the versions with those notes and puts two side
by side. "Go back to version 2" restores that page's files (`board` with `restore`), after keeping the current ones; when
other pages use a file it would change, nothing is written until the person says. The pictures and copies are the
person's own record, best left out of git. A page from a running app lists its source files as `sources` in
`design/swash.json`, or its versions are pictures only (`specs/features/design-history.feature`). History starts with
the first `board` run after this arrives: before-copies already in `design/feedback/` stay where they are.

**Connected.** In a session, `open-review` serves that page at an address only this computer can reach, until the
session ends ([ADR 0025](../docs/adr/0025-the-review-page-is-served-on-this-computer.md)). Send to Claude puts the notes
in the project and ends the command Claude waits on, which wakes it. One line on the page says what Claude is doing:
listening, working on a named part, asking something (answered there), ready, or not listening and how to wake it. New
work appears as each piece is written, and what the person is looking at stays until they ask for the new version.
Several things, or one about a page not on screen, are listed before they go, each removable, and only the person's press sends. A reload keeps what is
unsent; a new session has a new address, so send before ending one. Nothing leaves the computer. Opened from disk, the
page works without a session (`specs/features/connected-review-page.feature`).

**Still or Live.** One switch over whatever is on screen. Still holds it motionless, to mark up. Live hovers, presses,
types and plays: a page's motion can be replayed or slowed to a quarter, a note can name the moment, finished decks
play with their builds, and the brand kit's buttons, fields, switches, tabs and motion tokens can be tried. A page from
a running app is that app, framed with no way to reach or steer the review page; an app that refuses to be framed is
offered in its own tab. A device that asks for less motion gets less, with a way to see it anyway
(`specs/features/see-it-still-or-live.feature`).

**One component.** "Make me a price card" makes that one thing on the project's system, as a sample in
`design/components/<id>.html` with a page of its own under Components: working, in each of its states, and in place.
It opens in Live, its script sandboxed in its frame (no navigating the review page, no pop-ups). Marked `data-swash-mockup` (its value naming the idea) until the person keeps it, it is
checked like code and stays off the brand kit; keeping it builds it the project's way and writes its entry
(`specs/features/make-one-component.feature`).

**Pieces made our own.** On a project with components of its own or a library's, `design-build` makes each one a
page needs the product's own the first time, keeping its behavior, and writes its entry and sample, so the next
piece starts from it and the brand kit page shows what has been made (the review page's Components, until
`design/tokens/` exists). A library the developer is happy with is only themed. The guidance names no library
(`specs/features/build-a-page.feature`).

**Other ways to do a part.** Picking a part there also offers "Other ways" (up to eight) and "Add something", and
a set of options offers "Something else": put some together, more like one, change one thing or start over. The
variations of a part are copies of the page that differ in that part only, flipped through in place with the page
as it is among them; `check` reports one that reaches outside its part. On the connected page each
one appears as it is finished; from disk the person says "I've saved" and reloads
(`specs/features/variations-on-a-part.feature`).

**Sliders to play with.** On a listed page, "Ask for sliders" asks Claude for some, on the page or on a picked part: the ones the
person names, a number of Claude's own ideas, and 2 to 7 levels in each. Claude designs every level and writes them as data in
`design/work/<page>/controls.json`; only listed properties and plain values are taken, and nothing in it can load from an
address. The person then moves them in the page, with "Surprise me", undo, and "Side by side", which shows the
copies they kept and a few combinations. Moving one redraws the page at most once a frame, writes nothing and uses no Claude, and a page nobody asked about has
none. `verify` puts every level and combination on the page and reports a slider that shows nothing, or a level that breaks the
text or the controls. Copies outlive a reload where the browser keeps anything for the page; where it doesn't, the page warns first.

"Ask Claude to make this real" turns where the sliders are into one request, sent or saved with the notes; nothing in the project
changes before that. Claude writes it into the page, asks first when it would change the design system, compares the result with
what the person kept, and removes the page's `controls.json`: the page now starts there, so its old sliders would start from the
wrong place. The copies go with them, which the page says before the request is sent. `check` names a slider that was changed or taken away in between, so Claude asks instead of guessing. History shows
the version before with what they asked for, and the version after. Any other note written while sliders are moved says where they
were (`specs/features/play-with-a-design.feature`).

| Skill                 | What it leaves                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| --------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `design-start`        | Nothing itself: it plans and runs the stages a request needs, or offers them, holds what every stage does when no person is there to answer, the artifact format (`artifacts.md`), the design-thinking core (`thinking.md`) every making skill reads first and `idea.md`                                                                                                                                                                                   |
| `design-package`      | The brief (`design/brand/brief.md`: goal, audience, context of use, success, stakes and, where a business stands behind it, its goal and measure), and for an app, a screen set or a large feature the design package: product, stories, coverage and the definition of done                                                                                                                                                                               |
| `design-brand-kit`    | A brand kit proposal (tokens and a sheet) in `design/work/`, and the brand notes (`design/brand/guidelines.md`: voice, logo rules with `allowedOn` / `notOn`, fonts, pictures, scripts, mediums, approval) the `board` tool turns into the guidelines document                                                                                                                                                                                             |
| `design-layouts`      | Two or three greybox layouts, each from a goal tree, in `design/work/`                                                                                                                                                                                                                                                                                                                                                                                     |
| `design-directions`   | Two or three styled directions of the chosen layout in `design/work/`: drawn, or strengths of an aesthetic already chosen                                                                                                                                                                                                                                                                                                                                  |
| `design-figures`      | Charts, tables of numbers and diagrams inside a layout or direction                                                                                                                                                                                                                                                                                                                                                                                        |
| `design-explainer`    | A standalone explainer image (diagram, process, annotated illustration or infographic) as SVG and PNG, checked at the medium's canvases                                                                                                                                                                                                                                                                                                                    |
| `design-adopt`        | A proposal observed from an existing project's theme and components                                                                                                                                                                                                                                                                                                                                                                                        |
| `design-system`       | The system's files on request, without a brand kit: the system level settled and recorded, then the values in the project's own styling (and, for a growing system, a token proposal for the person's yes, the token and component maps and a `DESIGN.md`)                                                                                                                                                                                                 |
| `design-build`        | `design/reasons.md` (each choice and its reason, written first), then one page in the developer's own stack with the pieces it needed, run in their dev server and checked; a sketch's code says so and marks its gaps                                                                                                                                                                                                                                     |
| `design-guards`       | Guards in the project's own lint, tests and CI that the person said yes to, picked for its stack and stakes, and `design/project-map.md` (where its tokens, components, pages and theme files live)                                                                                                                                                                                                                                                        |
| `design-social-image` | A social image at each canvas, or a carousel, checked (the headline at thumbnail size too) and exported as a PNG per canvas or frame. By medium: `email-image`, a picture for an email; `poster`, a poster, flyer, billboard or web ad, as a PNG and, on paper, a PDF; `site-identity`, a site's icon files and link picture, seen among tabs and in a chat; `printed-piece`, a card, label or box as PDFs with its cuts and folds apart, and as an object |
| `design-logo`         | Three logo ideas that differ in kind, black on white, each its own page in `design/work/`; then the chosen mark as SVGs in `design/brand/` (full, short form, one color, on dark), its letters turned into shapes by `scripts/outline.mjs` with the installed browser, and its rules in the brand notes                                                                                                                                                    |
| `design-deck`         | A slide deck with its arc (`tree.yaml`) in `design/work/`, checked at the slide canvas, presenting full screen with a speaker view, and a PDF and an editable PowerPoint file with one slide per slide                                                                                                                                                                                                                                                     |
| `design-publication`  | A specification, guide, manual, mini textbook or lessons: a plan (`plan.md`), then LaTeX when a TeX engine is installed or HTML with print CSS, exported as a PDF at its trim, with imposition for print on the LaTeX route                                                                                                                                                                                                                                |
| `design-video`        | A video's plan in `design/work/`: story, through line, beats, resting frames as finished stills and the moves between them, which the review page plays, times and takes notes on, then the moves, exported as an MP4 or a looping GIF                                                                                                                                                                                                                     |
| `design-revise`       | One feedback note per instruction in `design/feedback/`, the change, and the version before it                                                                                                                                                                                                                                                                                                                                                             |
| `design-document`     | Component entries, interface contracts and user flows in `design/`                                                                                                                                                                                                                                                                                                                                                                                         |

**The maps.** The `project` tool writes two generated YAML files beside the CSS: `design/maps/tokens.yaml` (each
token by its job, grouped by type, with `token`, `css`, `tailwind` when that map is on, `text` for the `on-`
partner and `use`; tokens with no `$description` in an `undescribed` list) and `design/maps/components.yaml` (each
component entry's `name`, `use`, `not_for`, `variants`, `states` and `code`). `design-build` reads both before it writes code, and `design-brand-kit`,
`design-adopt` and `design-package` say they come with the projection. The `check` tool keeps them current like
the CSS. They hold no value, so they read the same in every theme. They earn their place when the project's
system level is a growing system (too large to see at once, or several sessions building on it); a project that
themes a component library as it is, or keeps a small brand kit, doesn't need to read them.

**Guards and the project map.** `design-guards` reads the project's stack and the tools it already runs, recommends the few guards its stakes earn (off-system values, accessibility in code and rendered, token-pair contrast, visual change, the Swash check), says what each can't see, and changes nothing until the person says yes. It adds a rule to the linter the project has, never a second one, and writes `design/project-map.md`: by path, no values, where the tokens, theme files, components, pages and routes live and how the project runs, builds and tests. `design-build` reads the map first. It makes no design, so it does not link the design-thinking core. The Swash check still runs only in Claude's session; its command line has a hook mode for later: `swash-local check --fail-on-findings` exits 3 when the result has findings (0 clean, 1 the tool failed, 2 a usage error; an incomplete result, or a tool with no verdict, exits 0).

**Light and dark.** A web app follows the person's system setting by default: the projected CSS sets the dark
palette under `prefers-color-scheme` and under `[data-theme="dark"]`, with no script and no flash. With the Tailwind
map on, the CSS also declares Tailwind v4's `dark:` variant on the same selectors; with `"tailwindVersion": 3` in
`design/swash.json` the `project` tool writes `design/maps/tailwind.config.js` instead (the colours as the token
variables, `darkMode` as the same variant). In both, only the brand's colours exist: Tailwind's default palette is
removed, so `bg-red-500` does not compile, and the `project` result says so in `notes`. `design-build` adds a switch (system, light, dark, remembered, no flash)
only when asked, from `skills/design-build/mode/`. The rendered checks run each page in each theme and name it
as `mode` on every finding; a finding the same in every theme comes once, with its themes as `modes`.

**Semantic colors.** The `generate` tool's colour generator makes the four core semantic colors (success,
warning, danger and info), each as a vivid fill with its `on-` color and a `-text` shade that meets the text floor
(`danger`, `on-danger`, `danger-text`), with their contrast in the report. It moves any that lands near the brand
or the accent to the far edge of its own family, naming the move in its notes; a semantic color the person set
(`semantic.colors`) is kept and any clash is reported instead. `neutral` gives the neutrals a direction (a warm
charcoal) in place of gray. Danger sits toward crimson and warning toward yellow, and `success`, `warning` and
`danger` are now fills, so **regenerating a system made with an earlier plugin moves its danger and warning**
(and adds info and the `-text` shades; text set in a status color moves to its `-text` shade); a system that is
kept keeps its values until the person regenerates it. A meaning of
the product's own (gain and loss, "submitted") is a token in the system named for its meaning; there is no tool
for it.

**The DESIGN.md.** The `project` tool also writes `DESIGN.md` at the repo root, in Google's
[DESIGN.md format](../docs/adr/0017-design-md-is-a-projection-in-googles-format.md) (alpha): the main theme's
tokens in the front matter (an extra theme as a group named after it) and a few lines in each of Google's
sections that link, with `@`-references, to the maps, the component entries and the brand notes. It is
generated and kept current like the CSS, and `design/` stays the one source of truth. A `DESIGN.md` that has no
generated header is the person's own: the `project` tool leaves it as it is, lists it in the result's `kept`, and
goes on. The `design-system` skill is how a developer asks for these files without a brand kit.

**How a skill names a tool or a rule.** A tool is "the `id` tool" (or "the `a` and `b` tools"), and a rule is
cited as `[rule: id]`. `npm run plugin:check` reads every skill and refuses a tool that the local server does
not list and a rule that `packages/design/rules/` does not ship, unless it is on the coming list in
`tools/plugin-check/coming.mjs`, which names the module card that brings each one in. When a module lands, its
ids leave that list: the check refuses an id that has arrived, one no skill names, and one whose card is done
without it. A skill also types no length, ratio, percentage or duration: the rules hold those values.

## The local server's build

`dist/swash-local.js`, `dist/deck-pptx.js`, `dist/page-libraries.js`, `dist/swash-tune.js`, `dist/film.js` and
`scripts/design-check.js` are built output, compiled from Swash's own code only and committed. After any change to
`apps/local`, a module in `packages/` or the knowledge corpus, rebuild them from the repo root and commit the
result with the change:

```sh
npm run build:local
```

`npm run check` runs `npm run local:check`, which builds in memory and fails while a committed file differs, and
`npm run plugin:check`, which fails when a compiled file imports a package `package.json` doesn't list, when it lists
one nothing imports or at a version other than the one the repo's lockfile resolves, or when a package in
`package-lock.json` has a licence not on the list in `tools/plugin-check/deps.mjs`. After changing a listed version,
run `npm install --package-lock-only --ignore-scripts` in `plugin/` and commit both files.
When two branches both rebuilt it, a merge conflicts on it: take either side, run `npm run build:local` on the
merged sources and commit the result.

## Rules for code in this folder

- Scripts use Node built-ins and relative imports only. A browser script (`design-check.js`, the tune script) has
  no imports at all; it reads culori from the page. Only the compiled files in `dist/` import outside packages,
  and they come from this repo's `apps/local` build, never by hand; `npm run plugin:check` exempts exactly the
  files in `dist/` from the import rule and checks their imports against `package.json` instead.
- Nothing here calls a model. `npm run plugin:check` enforces the format, the import rule, the tools and
  rules the skills name, a quoted plugin root in every command, and no card ids or eval notes in what ships.

## Before publishing

- The plugin sends nothing anywhere, so it needs no hosted privacy policy (ADR 0021). If a marketplace listing
  asks for one, it becomes a card then. A hosted connector comes back only with R2, signed in with OAuth
  and with a published privacy policy.
