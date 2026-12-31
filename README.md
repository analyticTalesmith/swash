# Swash

Swash is a Claude Code plugin for design that looks intended: before choosing a look, it settles who the design is
for, what it has to say and what success looks like. It builds in your project, with the framework and libraries you
already use, checks the result, and runs on your computer with no Swash account.

![The same bakery page on a phone at three moments. Saturday at 9 am: open until 2 pm, with today's bake. Monday: closed today, opens tomorrow at 7 am. New Year's Day: closed, opens tomorrow at 8 am.](docs/images/bakery.jpg)

_One page, three days. Claude made it with Swash from the [request below](#try-it), after a few questions and a
choice of three looks. The bakery is invented; its owner said neighbors know it by its green tiles._

## What it makes

- **Screens:** websites, app screens, dashboards.
- **Brand:** logos, design systems, brand kits, site icons, link previews.
- **Documents and slides:** decks (PDF and editable PowerPoint), reports, manuals, lessons.
- **Graphics:** social images and carousels, posters, flyers, email and explainer images, printed pieces.
- **Motion:** short films (MP4) and looping GIFs.

<p>
  <img src="docs/images/household-app.jpg" width="49%" alt="A household energy app drawn as a brass instrument panel, with gauges, gears, a dial and a lever">
  <img src="docs/images/budget-landing.jpg" width="49%" alt="A budgeting app's landing page in bold primary colors, with a cartoon fish that carries tally marks">
  <img src="docs/images/poster-and-flyer.jpg" width="49%" alt="A poster and a flyer for a free repair day, each with a patched lamp">
  <img src="docs/images/deck.jpg" width="49%" alt="Four slides from a deck about how languages name colors">
</p>

_Made by Claude while Swash was being built, some with earlier drafts of its guidance. The businesses and events are
invented._

On a **review page** in your browser you mark up the work, compare options, play with sliders and go back.

## Install

You need [Claude Code](https://code.claude.com/docs/en/setup), `git`, [Node](https://nodejs.org) 24 or later, and
Microsoft Edge or Google Chrome. In a terminal:

```sh
claude plugin marketplace add analyticTalesmith/swash
claude plugin install swash@swash
```

## Try it

Open `claude` in your project, or in an empty folder, and paste:

```text
Make me a landing page for my neighborhood bakery. People find it on their phones and want to know
what's baked today and whether we're open.
```

Expect a few questions first, then choices that are yours to make, then a page you can open and mark up. Your page
will come out differently from the one above: it depends on your answers.

## What to expect

- **It asks before it draws.** The goal, the audience, how they will meet the design and what success looks like
  are written down in your project (`design/`), so the next request starts from them.
- **You make the calls that shape the design.** A quick sketch takes one confirmation; a product or a brand gets
  more discussion. Say "just make it" and it takes its own recommendations and lists every one.
- **Checks report defects; they don't judge taste.** They look for things like low contrast, small text and
  targets, overflow and values that stray from your design system, and they say what they did not cover.
- **Your files stay in your project.** Swash sends nothing anywhere. Claude Code itself works as it always does:
  what Claude reads goes to the model. While the review page is connected, Swash listens on this computer only,
  until the session ends.
- **Use it in projects you trust.** To look at a page, Swash runs the project's own Playwright when it has one, so code in
  that project's `node_modules` runs on your computer, as it does when you run its tests.
- **Packages and browser.** Claude Code fetches the plugin's npm packages when it installs it. The browser is the
  one you already have; Swash downloads none.
- **Extra programs, only for some things:** [ffmpeg](https://ffmpeg.org/download.html) for GIFs and for your own
  sound on a video; a TeX engine to typeset a publication with LaTeX (without one it is built as a web page and
  printed to PDF); `pdftoppm` (Poppler) or `mutool` (MuPDF) so Claude can look over a publication's pages.

## Limits in 0.1

- Used for real on Windows 11 with Microsoft Edge. On Linux its tests pass on GitHub's Ubuntu with Google Chrome, but
  nobody has used it inside Claude there, and MP4 and LaTeX exports have not been tried. **Not tried on macOS**, or in
  claude.ai chat.
- Image exports hang with an unpacked developer build of Chromium on Linux. Use an installed Google Chrome.
- The code check reads CSS, HTML, JSX and TSX, not SCSS, Vue, Svelte or Astro files. Rendered checks still see the page.
- The editable PowerPoint export has not been checked by opening it in PowerPoint, Keynote or Google Slides.
- A logo comes with **no trademark search**. Search before you rely on one.
- The checks are not a full accessibility audit.
- It doesn't generate photographs. Bring your own pictures, or keep the placeholders.

[CHANGELOG.md](CHANGELOG.md) says what each version brings. Version 0.1 is the local plugin only; a hosted service
may follow ([roadmap](specs/story-map.md#mvp-slices)).

## Inside the repo

- [The plugin](plugin/README.md): its skills, scripts and local server, and how to install it from a clone.
- [Vision](specs/vision.md): what Swash is for and what it won't do.
- [Architecture](docs/architecture/README.md), [decision records](docs/adr/), [test strategy](docs/testing/strategy.md)
  and [specs](specs/README.md).
- [Source map](docs/sources.md): where each tool's code comes from.

<details>
<summary>The tools the local server offers (the skills call them for you)</summary>

| Tool               | Kind      | What it does                                                                                                    |
| ------------------ | --------- | --------------------------------------------------------------------------------------------------------------- |
| `contrast`         | verifier  | WCAG 2 and APCA contrast for a pair (translucent text blended over its background), nearest passing colour      |
| `color-vision`     | verifier  | Simulates protanopia, deuteranopia, tritanopia; flags merging colours and failing text, each with a fix         |
| `resolve-color`    | verifier  | Any colour input or name to exact OKLCH, hex, RGB, HSL and P3                                                   |
| `ramp`             | generator | Keeps the brand colour in a 50–950 ramp of in-gamut shades (or vivid), ends warm or cool; Tailwind, CSS, JSON   |
| `type-scale`       | generator | A modular type scale with line heights and weights, as tokens and CSS                                           |
| `knowledge-search` | knowledge | BM25 search or list over the pattern library (aesthetics, sectors, tone, media, UX); filter by tone, medium     |
| `knowledge-get`    | knowledge | Read one entry in full (a medium with its canvases), or one of its passages or sections                         |
| `validate-design`  | verifier  | Local only: validates `design/` and its rule layer, naming each problem's file and field; counts the rules      |
| `check`            | verifier  | Local only: checks your code against your `design/` system and its rules, and plans the rendered checks         |
| `verify`           | verifier  | Local only: renders planned pages in a browser; checks contrast, size, targets, overflow, named defaults        |
| `context`          | knowledge | Local only: the tokens, contracts, decisions, feedback and gaps for one component or a job in words             |
| `generate`         | generator | Local only: a palette that meets your contrast floors, a spacing scale, or a seeded draw of directions or ideas |
| `apply`            | generator | Local only: applies a proposal from `design/work/` with a decision note, then projects the tokens               |
| `project`          | generator | Local only: writes your tokens as CSS variables, a resolver and the Tailwind and shadcn maps                    |
| `sync`             | generator | Local only: reads your existing CSS variables and components into a proposal for the design folder              |
| `board`            | generator | Local only: writes the board (before a system, the options alone), brand kit, tune, review and stress pages     |
| `open-review`      | generator | Local only: serves the review page to this computer while the session lasts, so notes are sent, not saved       |
| `tell-review`      | generator | Local only: says on that page what Claude is working on, asks or has ready                                      |

Every tool is deterministic: the same input (and, for a local tool, the same project files) always gives the
same output. `verify` also depends on the browser it renders in, so a different browser or font can change what
it finds, and `apply` dates the decision note it writes with the day it runs. `board` records the time of each round it keeps in
a page's history. `open-review` and `tell-review` act on the page
this session has open, so what they answer depends on the session.

"Local only" marks the tools that read or write your project, so a hosted service could not serve them.

</details>

## Working on Swash

Node 24 or later.

```sh
npm run setup          # install, and turn on the git hooks (secret and private-data scans)
npm run check          # everything that must pass before a commit
npm run build:local    # rebuild the plugin's server after changing apps/local or a package, and commit the result
```

`apps/api` holds the server for the planned hosted service; the plugin doesn't use it.
`AUTH_MODE=dev-open npm run dev` runs it on port 8080.

## Security

See [SECURITY.md](SECURITY.md). No secrets, state or access lists live in this repository.

## Credits

The color engine is vendored from [ThemeWorks](packages/engine/vendor/README.md), and the type scale and the first
knowledge library come from Prism, both by the same author under MIT. The guidance and the library are written in
our own words from the sources their registers name ([ADR 0012](docs/adr/0012-library-content-is-original-synthesis.md)).

## License

[MIT](LICENSE). The plugin also contains work by others: see
[third-party notices](plugin/THIRD-PARTY-NOTICES.md).
