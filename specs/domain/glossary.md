# Glossary (the ubiquitous language)

Use these words, with these meanings, in specs, cards, code and tests. Add a term here before using a new one.
Where a common word means something narrower here, the narrower meaning wins.

## Design tools

- **Tool:** one capability exposed through the registry: an id, an input schema, and where it **runs**:
  **anywhere** (a pure `run`, so any front door may serve it) or **local** (a `run` given the project folder,
  so only the local server serves it) (ADR 0015). Kinds: **generator** (makes values), **verifier** (checks
  values), **knowledge** (finds guidance).
- **Module:** one bounded context's package in `packages/`, reached only through its index (or its `browser`
  entry, from a page script), which exports the module's tools as `tools`.
- **Front door:** a way in to the tools, built from the modules' tools: the **local server** (`swash-local`,
  `apps/local`: MCP over stdio and a command line, every tool, run by the plugin on the user's machine) and the
  **hosted server** (`apps/api`: REST, MCP over HTTP and the web, anywhere tools only).
- **Colour:** any input a user might type (a name, hex, `oklch()`, `rgb()`, `hsl()`); resolved to OKLCH.
- **Ramp:** the shades of one colour at fixed **stops** (50-950), even in lightness and kept in gamut.
- **Pair:** a foreground and background colour checked together.
- **Floor:** the minimum a pair must reach, for example WCAG 4.5:1 for body text or an APCA Lc value.
- **Gate:** a deterministic check that a result meets a floor. A gate **fires** when it fails, producing a
  **finding**.
- **Finding:** what a gate reports: the rule, the values, and a suggested **fix** when one exists.
- **Fix:** the nearest colour (same hue) that makes a pair reach its floor. **Reachable** if one exists in gamut.
- **Colour-vision simulation:** the colours as seen with protanopia, deuteranopia or tritanopia.
- **Confusable:** two colours whose simulated difference (CIEDE2000) is under 10.
- **Type scale:** font sizes from a base and a ratio, with line heights.
- **Token:** a named design value (`color.primary.500`) a developer can use. **Export** turns tokens into
  Tailwind, CSS variables or DTCG JSON.
- **Semantic color:** a color that means one thing everywhere in the product, named for its meaning, not its hue
  (`color.danger`, `color.gain`, never `color.red`), and never borrowed for another meaning, for decoration or
  for the brand. The four **core** ones, made for every system: **success** (done, saved, passed), **warning**
  (needs attention), **danger** (failed, an error, a destructive action) and **info** (neutral news, a hint).
  Warning and danger may share one color when the product need not tell them apart. A **project's own** semantic
  color carries a meaning of that product (gain and loss, "submitted"), as a token with its meaning in its
  description.

## Design knowledge

- **Corpus:** the design-knowledge entries shipped with the service.
- **Entry:** one document in the corpus (an aesthetic, sector, register, lens, medium or UX pattern).
- **Search:** BM25 ranking of entries for a query. **Recall@5:** how often the expected entry is in the top 5.
- **Sources register:** per entry, the sources it drew on: link, licence (quote or facts only), date read and
  what each informed. Kept apart from the entry; only each source's id, title and URL reach agents,
  and its licence, date read, what it informed and any source text never do.
- **Synthesis:** an entry written in our own words and structure from at least two sources, with our calls on
  what is required, recommended, optional, a decision between options, or to avoid (ADR 0012). An aesthetic is
  our own design synthesis and needs no sources (ADR 0013), and so is a sector (ADR 0014).
- **Aesthetic kit:** the form of an aesthetic entry: a required core (spirit, fit, colour character,
  signature, neighbours, what success looks like, vocabulary), then whatever iconically makes that aesthetic,
  concrete where it is recognised by concrete things. It informs a design and leaves the medium's form to the
  medium's entry. Its **fit** says how far to take it: **a touch**,
  **themed** or **immersive**.
- **Colour character:** how an aesthetic's palette behaves (scheme type, temperature, intensity), from which
  Claude builds a palette for the user's brand. Named colours appear only as **core inspirations**, where the
  aesthetic is known for them (vaporwave's cyan and magenta).
- **Sector:** a broad field products belong to (finance, health, entertainment …), described by its
  **pressures** (stakes, pace, breadth, tone) and its zones. An aesthetic's front matter names the sectors it
  suits, its mood and its weight, so search can find it by sector and feeling.
- **Protected zones:** what a sector keeps clear and legible whatever the aesthetic (amounts in finance, dosage in
  health). **Expressive zones:** where an aesthetic can speak. An aesthetic's level applies to the expressive zones;
  the protected zones stay clear and legible, ahead of the look.
- **Publication:** a document read at length or kept for reference (a technical specification, a user guide, a
  manual, a mini textbook, a course's lessons), typeset for reading and print.
- **Callout:** a set-off box in a publication with one named job (a key idea, a pitfall, a runbook, a template).
- **Business goal:** what the business needs a design to achieve and how it is measured (sign-ups, renewals,
  fewer support calls), named in the brief beside the user's goal.
- **Stakes:** how far a design goes, recorded in the brief as `stakes`, chosen by the person or assumed with its
  reason: **sketch** (a toy, a demo or a prototype), **product** (a real product or page) or **brand** (a launch,
  or a system others build on). They set how many of the calls that shape a design come to the person. Not the
  **system level**, nor the stakes among a sector's pressures.
- **Deceptive pattern:** a design that gets a business result by misleading people (false urgency,
  confirmshaming, hidden costs, a hard-to-find cancel). Swash never makes one.

## Access

- **Prospective user:** signed in, not yet approved.
- **Approved user:** on the allowlist; may call tools.
- **Admin:** approves, declines and revokes users; watches health and spend.
- **Access request:** a prospective user's ask to be approved.
- **Revocation:** removing approval; every token of that user stops working at once.
- **Client:** the AI app acting for a user (Claude Desktop, Claude Code, claude.ai), identified by its Client ID
  Metadata Document (CIMD).
- **Agent:** the model inside a client. An actor in scenarios, because it writes tool arguments.
- **Principal:** the verified identity on a request: user id, tenant id and scopes. Only Access creates one.
- **Tenant:** the unit of data isolation. One user is one tenant until sharing exists.

## Plugin

- **Plugin:** the local half of Swash, installed in the user's Claude: skills, scripts, the local server
  and the connector to the hosted server (ADR 0011, 0015).
- **Design package:** the `design/` files Claude writes before a build: product, stories, coverage and done.
- **Acceptance criterion:** one observable result a story must show, with an id like `S-C2.3` (story `S-C2`).

## Kits

- **Kit:** a design system: tokens plus the choices behind them. It lives in the user's repo (`design/`), never on
  the server (ADR 0009). The server-side saved kits of draft 2 are superseded.

## The design folder

The `design/` folder in the user's repo, as the design module (`@swash/design`, from Prism) reads it.

- **Design folder:** `design/` in the user's repo: the kit, its decisions and the work in flight. Swash
  **validates** it before anything reads it: every **problem** is named by its file and **field** (a dotted
  path, or `(file)`, `(body)` or `(folder)`), and all problems are reported at once.
- **Settings file:** `design/swash.json`: the main theme, the org and project prefixes, rule **layers** from
  other folders, the media and the pages to render. A design folder needs one; `{}` is enough.
- **Design file:** a file in the design folder with a known format: the brief (`brand/brief.md`), a
  **decision note** (`decisions/`), a **component entry** (`components/`), an **interface contract**
  (`contracts/`), a **user flow** (`flows/`), a **token file** (`tokens/`), a **rule layer file** (`rules/`), a
  feedback note (`feedback/`) and a work manifest (`work/<id>/manifest.json`). Other files are listed as
  **skipped**, with the reason.
- **Decision note:** what was decided, the reason type (requirement, evidence or preference), the options
  considered and why each lost, the files it changed, and the reasons in prose. A note may name the earlier note
  it replaces (`supersedes`); the earlier note's file stays as written, and it reads as **replaced**.
- **Work in flight:** drafts in `design/work/`, not validated until a manifest names their stage, medium and
  canvas.
- **Coverage:** what a validation or check read (with each file's format) and skipped (with the reason).
- **Token file:** DTCG JSON in `design/tokens/`: groups of tokens, each with a `$type` and `$value`. A token's
  value may be an **alias** (`{color.brand}`) of another token of the same type.
- **Theme:** a palette the page can switch to. The **main theme** (light or dark, from the settings file) is
  the token files; each **extra theme** is a folder `design/tokens/themes/<name>/` that changes only tokens the
  main theme has, with the same types.
- **Control edge** (`border-control`): the colour of the edge a person finds a control by, at the non-text contrast
  floor against every surface. `border` divides and may stay light.
- **Generated file:** a file Swash writes from the design folder (CSS in `design/css/`, the maps in
  `design/maps/`, the board pages, and `DESIGN.md` at the repo root), marked
  by its header so it is never mistaken for a hand-written one.
- **Proposal:** a folder of draft design files in `design/work/<id>/` (tokens and rules), written by a
  generator or a **sync**. **Applying** it copies its files over `design/` in one step, with a decision note,
  and only if the result is still a valid design folder; then the token files are projected again.
- **Projection:** what the project tool makes from a valid design folder: the CSS (one file per token group, an
  index, the resolver, and the Tailwind and shadcn maps the settings file turns on), the token map and
  component map, and the DESIGN.md.
- **Token map:** the generated YAML `design/maps/tokens.yaml`: one entry per token by its job, grouped by type
  (colour first), with `token`, `css`, `tailwind` (when that map is on), `text` (the `on-<name>` partner, when
  there is one) and `use` (its `$description`); tokens with no description are in a separate `undescribed` list.
  It holds no value, so it reads the same in every theme. An agent reads it before it writes code.
- **Component map:** the generated YAML `design/maps/components.yaml`: one entry per component entry with `name`,
  `use`, `not_for`, `variants`, `states` and `code` (the path, then `#` and the export), or, with no entries, an
  empty list and the order to follow (compose from the tokens, then propose an entry).
- **DESIGN.md:** the file at the repo root that coding agents and Google's tools read as a design system, in
  Google's open format (alpha; [ADR 0017](../../docs/adr/0017-design-md-is-a-projection-in-googles-format.md)):
  tokens in the front matter and ten prose sections in a fixed order. In Swash it is a **projection** of
  `design/`, which stays the one source of truth: the project tool writes it as a generated file (its header is a
  YAML comment on line 2, since the front matter must come first), the main theme's tokens in the front matter
  with an extra theme as a group named after it, and each section a few lines that link with `@`-references to
  the maps, the component entries, the rules' reasons and the brand notes. A `DESIGN.md` with no generated
  header is the person's own: the project tool leaves it as it is and says so in the result's `kept` list.
- **Sync:** reading a project's existing CSS custom properties and component exports into a proposal, so a
  project that already has a design adopts the design folder without retyping it.
- **Context:** the design facts for one component or a job in words: its tokens with their values in every
  theme, its contracts and flows, the decisions that chose them, open feedback, and the **gaps** (what is
  missing for the job).
- **Idea:** the one thought a design is built on, joining truths from the brief, and doing a job on each screen, slide or
  frame. A design asked to be plain has none.
- **Idea facet:** one thing an idea can vary (the time, the place, the thing at its center, the light, the point of view),
  with its levels. Not a facet of the pattern library.
- **Direction:** one aesthetic drawn for a brief. A **draw** is seeded and repeatable: it picks distinct
  aesthetics from the library that name the brief's registers and medium, spread across colour approaches.
- **Rule:** one design rule as a **rule record** (YAML): a statement, guidance, why, params, the
  **detectors** that find it, and its **tier**: **floor** (a minimum, which may only be tightened), **guard**,
  **style** (with a budget per page or section) or **judgment** (needs a person).
- **Rule layer:** where a rule comes from: **shipped** with Swash, an **org** layer, or the **project's**
  `design/rules/`. A project file with a shipped rule's id is an **override**: it changes only params, guidance
  or **off** (a style or guard rule switched off with a reason). The **effective** rules are the shipped rules
  with the project's layer over them.
- **Detector catalogue:** every detector a rule record may name, its kind (static or rendered) and the params it
  reads. The checks module supplies the detectors themselves.

- **System level:** how much design system a project keeps, settled with the person and recorded with its reason:
  a **themed library** (a component library's own theme values set from the brand, no token files), a **brand
  kit** (a small set of named values with reasons), or a **growing system** (tokens, component entries and maps,
  each added when first needed). A level can rise later; the person decides.
- **Purpose token:** a token named for one deliberate departure from the kit (`color.promo.accent`), with a
  description of what it departs from and why; the kit's own token is left unchanged.
- **Project map:** the file that says where the project's tokens, components, pages and theme files live.

## Checks

- **Check:** judging the project's code and pages against the effective rules. A **static** check reads source
  files (CSS, HTML, JSX); a **rendered** check needs the page drawn in a browser. Its answer is a **verdict**:
  the findings, the coverage, and a result of **clean**, **findings** or **incomplete** (something still needs a
  render or a person).
- **Render plan:** the pages a check could not judge from source, each with its canvases, a width and a height each
  (from the settings file or its medium's canvases, a fixed canvas at its exact size), its themes and an id that changes when what it renders from changes.
- **Evidence:** what rendering one planned page at one width (and theme) found, with the rules it ran; **verify**
  turns evidence into a verdict, and refuses evidence for a plan, width or theme it did not ask for. It renders
  its own whenever a browser can start; evidence from elsewhere is judged only when none can, and never gives
  **clean**.
- **Off-system value:** a colour, size or space in code that is not one of the tokens; its finding names the
  nearest token, and gives the exact fix when a token holds that value.
- **Drift:** code and design folder moving apart: code naming a token variable no token gives, a component
  entry pointing at code that is gone, or an exported component with no entry.
- **Named default:** a pattern generated design falls into whatever the brief (a gradient heading, a row of
  three cards, a pill that states nothing, a cream page with deep green or marigold), named by a rule in the `named-defaults` family. A **style** rule
  with a budget. A design may use one when the brand, the aesthetic, the sector or the brief gives a reason,
  recorded in `design/reasons.md` before the build; without one, the check reports it and asks for the reason or
  another choice ([ADR 0016](../../docs/adr/0016-named-defaults-need-a-reason.md)). Formerly "tell".
- **Stress preview:** a saved page redrawn with harder content (long words, many items, empty lists) to show
  where its layout breaks.
- **Page stamp:** the line after a generated page's header naming the files it was made from and a hash of them,
  so the check can say a page is stale without drawing it again.
- **Placeholder:** an element that stands for a picture still to come (`data-swash-placeholder`); contrast against
  it is not judged.
- **Project guard:** a check that runs in the person's own project (a lint rule, an accessibility or contrast
  test, a visual comparison, the Swash check in a hook or CI), set up with the person's yes so the design holds
  after Claude's session ends. Not the rule **tier** called guard.

## Pages

The pages the surfaces module (`@swash/surfaces`, from Prism) writes into `design/board/` for a person to open
from disk. Each is a generated file with a page stamp.

- **Board:** `design/board/index.html`, one page with the system's views: tokens, brand kit, components, pages,
  stress, layouts, directions and work. Before a system exists (no token file), it shows the layout and direction
  options alone, so they can be compared side by side.
- **Brand kit page:** `design/board/kit.html`, the brand board, the palette and the components drawn from the
  tokens in every theme, in tabs, with the tune panel and a note box for Claude beside each part.
- **Tune panel:** sliders over the token files in a page, with live contrast against the floor. **Saving**
  writes whole token files, their projection and a note into the design folder the person picks. A **tune
  page** (`design/board/tune/<page>.html`) is a saved page's copy with the panel open.
- **Review copy:** `design/board/review/<artifact>.html`, an artifact with the review panel, where the person
  picks a part, an area or words and pins a note. Saved notes wait in `design/feedback/inbox/` as a **review
  notes file** until Claude writes them as feedback notes.
- **Review page:** `design/board/review.html`, everything there is to judge in one place: the sets of options waiting
  for a choice, the finished pages, then the brand kit, each a review copy. One save writes one notes file,
  `design/feedback/inbox/notes-<stamp>.json`, holding the choices, the notes, the requests about a part, for sliders or to make a kept version real, and the asks about a set.
- **Component sample:** `design/components/<id>.html`, the page that shows one component working and in its states.
- **Mockup:** a component sample not yet kept in the project, marked `data-swash-mockup`. It is checked against the system like code and stays off the brand kit until the person keeps it.
- **Part:** a piece of a page a person picks by pointing, named in plain words with what it sits in ("Price, in Starter kit").
- **Request:** what a person asks to have made on a part: other ways to do it, or something added there.
- **Variation:** an option that is a copy of a listed page differing in one part only. The variations of a part make a set, the page as it is among them.
- **Slider:** something about one listed page that a person asked to move, named by what they see ("How loud it is"). It is a row of 2 to 7 **levels**, each a version Claude designed, or a few **choices** with no order. Declared as data in `design/work/<page>/controls.json`.
- **Combination:** where every slider of a page is at once. Claude lists the ones "Surprise me" and "Side by side" offer.
- **Copy:** a combination the person set aside in the review page to compare with. It lives in their browser, survives a reload, and goes when its slider changes or the page's sliders go.
- **Kept version:** the combination a person asks Claude to make real. It is sent once, with the notes, and changes nothing in the project until Claude acts on it. The page then starts there, and its old sliders are removed.
- **Video plan:** a film before it is animated: its story, through line, beats, frames and moves.
- **Beat:** one thing the viewer learns or feels, landing on one or more frames.
- **Frame:** a still picture the film rests on, for a set time and a reason.
- **Move:** how one frame becomes the next, and what that tells the viewer.
- **Film:** a video's plan played: its frames for their rests, its moves between them.
- **Loop:** a film whose first frame moves from its last.
- **Still:** the review page showing an item with nothing moving, to mark it up.
- **Live:** the review page showing an item as it behaves: hover, press, type, motion and slide builds. For a page from a running app, the app itself.
- **Connected:** the review page while a Claude session is serving it, so each hears the other (ADR 0025).
- **Ask:** more than a choice about a set: put some together, more like one, change one thing, or start over.

## Operations

- **Likes and dislikes:** what a person shows draws them or puts them off, from any field, recorded in the brief as `likes` and `dislikes`, each with what about it. A like is drawn from, never copied; a dislike is a limit on every later choice until the person changes it.
- **Round:** a page of a design as the person last saw it, kept before their notes on it are acted on, with those notes.
  The review page calls it a version. Not an **iteration**, which is a slice of Swash's own work.
- **Trace id / reference id:** the W3C trace id of a request. Returned as `x-request-id` and shown to users as
  "ref" so an operator can find the request.
- **SLO:** availability 99.9% a month; tool-call p95 under 500 ms at the server.
- **Spend cap:** the budget limit at which the service pauses instead of billing.

## Process words

- **Slice / MVP slice:** a vertical cut through the story map that a user can see working end to end.
- **Iteration:** the time it takes to deliver one slice (or part of one). Its length varies; it ends when the
  slice is accepted, not on a date.
- **Card:** one unit of work on the board, sized to one session. Cards and the board are
  kept in the private repo.
- **Living suite:** the tests kept in the repo and run on every change. **Scratch tests** steer TDD and are
  pruned before review.
