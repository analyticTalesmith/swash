# Story map and validation plan (draft 5, 2026-12-19)

What Swash must do for people, from the [vision](vision.md). Two maps, validated two ways:

- **Behaviour map:** what people (and their agents) do, as user stories. Each story gets **Gherkin scenarios**
  that run as tests (vitest-cucumber) once it is refined into a card.
- **Architecture map:** what the system must withstand, as **quality-attribute scenarios**. Each one has a
  measure and a **fitness function**, an automated check that fails when the property breaks.

**Release rows:** WS is the walking skeleton, R1 the first public release, R2 later. **Status:** _carried over_
means built in Prism and moving into Swash's local half; _new_ means not built anywhere yet. Story ids use a dot
(`C.4`) so they don't collide with the draft 2 ids that existing cards still cite (see the appendix).

Draft 3 replaces Part 1 with the approved vision: one product with Prism, kits in the repo, a hosted pattern
library with composable facets, first persona the developer without a designer, and UI plus slides and media in
R1. Part 2 (quality scenarios) is still draft 2 and will be revised to match.

Draft 4 adds the stories the 2026-12-09/10 spikes supported ([ADR 0010](../docs/adr/0010-design-quality-from-routed-context-and-checks.md)):

- routing by medium and screen type
- seeded skeletons
- chart forms by data relationship
- storytelling arcs for decks
- an icon set
- the taste ledger
- the crash and alignment checks, and one fix pass

Draft 5 follows [ADR 0022](../docs/adr/0022-swash-encodes-the-what.md) (Swash encodes the what) and the
2026-12-19 story-map review:

- activity M, understand and decide, with the stories the design-thinking cards already cite (M.1-M.8)
- "on purpose", the vision's measure, as a story (M.9)
- one idea per design, quiet or loud as the brief asks, as a story (M.10, added 2026-12-23)
- seeing a design's rounds and going back, as a story (F.6, added 2026-12-23)
- trying a part of a page other ways, in place, as a story (F.7, added 2026-12-23)
- one component on its own, still or live previews, and playing with a design, as stories (F.8 to F.10, added 2026-12-23)
- asking and seeing Claude's work arrive in the open page, as a story (F.11, added 2026-12-23)
- business goals beside user goals (B.7)
- a just-enough design system (D.8)
- publications (E.8)
- guards in the person's project and a project map (G.12, H.4)
- the MVP slices, lifted out of the superseded appendix into Part 1 as the living plan

Rows marked _spike-backed_ won a blind owner comparison or a code measure against plain Claude. The spikes were small (B.5 is one
app; G.9's recall is 16 of 17 edges), and their records are kept in the private repo.

---

## People

- **Developer or small team without a designer** (first persona): building in their repo with Claude Code;
  wants staff-designer craft by default.
- **Designer working with Claude:** wants their decisions followed, fast exploration, and to tune by eye.
- **Maker in claude.ai chat:** no repo, no terminal; wants a professional kit, page or prototype from a
  conversation.
- **Prospective user:** signed in, not yet approved.
- **Agent:** the user's Claude, calling tools for the user. An actor, because it writes the tool arguments.
- **Library curator:** the owner, growing the pattern library and proving each change helps.
- **Admin:** the owner, approving people and watching health, spend and quality.
- **Operator:** the on-call engineer. Deploys, debugs, responds to incidents.

---

# Part 1: Behaviour

## The backbone

| #   | Activity                     | Who                     | Their question                                                          |
| --- | ---------------------------- | ----------------------- | ----------------------------------------------------------------------- |
| A   | Get in and connect           | prospective user, admin | "Can my Claude use Swash?"                                              |
| B   | Frame the job                | user, agent             | "What am I building, for whom, and what does good look like?"           |
| C   | Choose the structure         | user, agent             | "Which patterns, layouts, navigation and flows fit this job?"           |
| D   | Set the look                 | user, agent             | "What does our brand look like as a system that passes the floors?"     |
| E   | Build it right               | agent                   | "Which component, state, interaction and token here?"                   |
| F   | See and steer                | user                    | "Show me, and let me change it by eye."                                 |
| G   | Prove it                     | user, agent             | "Is it accessible, on-system and true to the pattern?"                  |
| H   | Keep it and pick it up later | user, agent             | "Why did we choose this, and what's still open?"                        |
| I   | Share and hand off           | user, agent             | "Give the developer, the docs site or Figma what they need."            |
| J   | Grow the library             | curator                 | "Is this new or changed pattern better, by the evals?"                  |
| K   | Run the service              | admin, operator         | "Who's in, what's it costing, is it healthy?"                           |
| L   | Learn from use               | admin, curator          | "Which checks fire most, and which patterns are asked for but missing?" |
| M   | Understand and decide        | user, agent             | "What must this get across, to whom, and who makes the calls?"          |

Letters are ids, not order: M runs between B and C, after the brief and before any structure or look.

## Stories

### A. Get in and connect

| #   | Story                                                                                          | Row | Status                                                                                          |
| --- | ---------------------------------------------------------------------------------------------- | --- | ----------------------------------------------------------------------------------------------- |
| A.1 | As a prospective user, I request access with Google, and I'm told when I'm approved            | WS  | new                                                                                             |
| A.2 | As an admin, I approve or decline access requests from a queue                                 | WS  | new                                                                                             |
| A.3 | As a user, I install the Swash plugin once, and it works in claude.ai, Desktop and Claude Code | WS  | carried over (Prism installs as a plugin and a Desktop extension); new for the hosted connector |
| A.4 | As a user, I see and revoke the clients connected to my account, and I can delete my account   | R1  | new                                                                                             |
| A.5 | As an admin, I revoke a user, and their access stops at once                                   | R1  | new                                                                                             |

### B. Frame the job

| #   | Story                                                                                                                                                                                                                                                                         | Row | Status                                             |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --- | -------------------------------------------------- |
| B.1 | As a developer with a vague idea, Claude interviews me briefly and writes a brief I accept: who it's for, the job, the medium, the tone, what good looks like                                                                                                                 | R1  | carried over                                       |
| B.2 | As a user, I name the domain, product type and feel ("adult edtech, learning platform, calm and editorial"), and get a design recipe that composes them, with tensions named and resolved, saved in my repo                                                                   | R1  | new (spike first)                                  |
| B.3 | As a user, I swap one facet (same product, a different aesthetic or navigation model) and see what changes and why                                                                                                                                                            | R1  | new                                                |
| B.4 | As a developer with an existing app, Claude reads my theme and components into a first `design/` folder, marking what it saw and what it guessed                                                                                                                              | R1  | carried over                                       |
| B.5 | As a developer without a designer, Claude turns my accepted brief into a design package in my repo (product, stories with observable acceptance criteria, coverage of every action by every input, and a definition of done), grounded in the pattern library where it can be | R1  | new, spike-backed (48 vs 41 of 48 held-out checks) |
| B.6 | As a developer whose repo keeps a DESIGN.md, Claude reads it as the design system (tokens, rules, components), builds views from it, and writes what changes back to it                                                                                                       | R1  | new (owner, 2026-12-14)                            |
| B.7 | As a person designing for a business, my brief names the business goal and how it is measured beside the user's goal, and Claude weighs them, brings any tension to me, and never tricks people                                                                               | R1  | new                                                |

### C. Choose the structure

| #   | Story                                                                                                                                                                              | Row | Status                                                                                      |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --- | ------------------------------------------------------------------------------------------- |
| C.1 | As an agent, I find the patterns for the user's job by describing the job, and cite them by id                                                                                     | WS  | new (Prism has keyword search over the corpus)                                              |
| C.2 | As a user, I see two or three greybox layouts drawn from different patterns, and pick one; repeated builds draw different structure skeletons by seed, so they don't converge      | R1  | carried over; skeletons new, spike-backed (3× structural variety, preferred or tied 5 of 6) |
| C.3 | As a user, for a flow (onboarding, checkout), I get its steps, branches and failure states before any screen                                                                       | R1  | carried over (flows are documented and checked in Prism); new as library patterns           |
| C.4 | As a user, I get a navigation model that fits my product type, with its rules: where people land, how they keep their place, mobile collapse, keyboard and screen-reader behaviour | R1  | new                                                                                         |
| C.5 | As a developer, Claude follows my domain's norms without my knowing them (for fintech: confirmations, tabular numbers, no colour-only meaning)                                     | R1  | new                                                                                         |
| C.6 | As a user, I'm told when my job has no good pattern yet, and the gap is logged anonymously for the curator                                                                         | R2  | new                                                                                         |
| C.7 | As a developer, my brief is routed by medium and screen type (a blog post, a product listing, a data-dense table, a talk deck), and Claude gets only that screen type's guidance   | R1  | new, spike-backed (structured context chosen by code won every spike it was in)             |

### D. Set the look

| #   | Story                                                                                                                                                                                                                          | Row | Status                                                                                  |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --- | --------------------------------------------------------------------------------------- |
| D.1 | As a user, I get a colour ramp and pairs that meet the contrast floors without checking them myself                                                                                                                            | WS  | carried over                                                                            |
| D.2 | As a user, I get a brand kit (colour, type, spacing, radius, motion, states, focus) that says when to use what                                                                                                                 | R1  | carried over                                                                            |
| D.3 | As a user, I see two or three directions that differ visibly and fit the recipe, and choose or mix                                                                                                                             | R1  | carried over                                                                            |
| D.4 | As a user, dark mode is designed as its own palette, not inverted                                                                                                                                                              | R1  | carried over                                                                            |
| D.5 | As an expressive brand, my system holds deliberate variety: accent rotations, shape sets, signature moves                                                                                                                      | R1  | carried over                                                                            |
| D.6 | As a user, the pages I keep and drop on this project steer later builds, measured on the renders, with a density cap and my own words                                                                                          | R2  | new, spike-backed at the bar (preferred 4 of 6; overshot toward density before the cap) |
| D.7 | As a user with a brand kit already, I add to it (a colour role, a component, a medium) and the addition fits what is there, with its reason recorded                                                                           | R1  | new (owner, 2026-12-14)                                                                 |
| D.8 | As a developer, Claude sizes my design system to the project (a library's defaults themed, a brand kit, or a growing system), creates each token when a page first needs it, and names a deliberate departure as its own token | R1  | new (owner, 2026-12-19)                                                                 |

### E. Build it right

| #   | Story                                                                                                                                                       | Row | Status                                                                 |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- | --- | ---------------------------------------------------------------------- |
| E.1 | As a developer, Claude looks up the component pattern, its states and keyboard behaviour, and the tokens, before writing code                               | R1  | carried over                                                           |
| E.2 | As a developer, interactions follow the cited pattern (undo, optimistic update, confirm), not Claude's default                                              | R1  | new                                                                    |
| E.3 | As a user, the same kit and recipe drive slides, social images and documents, using media patterns                                                          | R1  | new                                                                    |
| E.4 | As a developer, my tokens are written into my repo in the form my stack uses (CSS variables, a Tailwind theme, a component library's variables, SCSS)       | R1  | carried over                                                           |
| E.5 | As a user, every chart uses a form that fits the data relationship (change over time, ranking, part to whole, deviation), looked up before the build        | R1  | new, spike-backed (0 of 12 wrong forms vs 4 of 12 on ambiguous briefs) |
| E.6 | As a user, my deck follows a storytelling arc for its type (pitch, teaching, report, corporate) and for talk or read-alone                                  | R1  | new, spike-backed (preferred 2 of 3; fewer deck-check breaks)          |
| E.7 | As a developer, Claude uses icons from an open-licence set, by name, where they help people tell things apart                                               | R2  | new (plain Claude won one brief with purposeful icons; not yet spiked) |
| E.8 | As a person writing a specification, guide, manual, textbook or lesson, I get a publication typeset for reading and print, as a PDF or the format I ask for | R1  | new (owner, 2026-12-19; `publications`)                                |
| E.9 | As a developer, the first time a page needs a piece, Claude makes my library's version our own, and that piece sets the standard the next ones follow       | R1  | new (owner, 2026-12-25)                                                |

### F. See and steer (inside Claude)

| #    | Story                                                                                                                                                 | Row | Status                                                       |
| ---- | ----------------------------------------------------------------------------------------------------------------------------------------------------- | --- | ------------------------------------------------------------ |
| F.1  | As a user, I see my kit as a board in the conversation: palette, type, components                                                                     | R1  | new (Prism's board opens from disk)                          |
| F.2  | As a user, I tune tokens with sliders and see live contrast warnings; saving writes the change to my repo through Claude                              | R1  | new (Prism's tune panel is on disk)                          |
| F.3  | As a user, I see my palette as people with colour-vision deficiencies see it                                                                          | R1  | new                                                          |
| F.4  | As a user, I click an element on a rendered page and leave a note that Claude acts on                                                                 | R2  | carried over (Prism review page); new inside Claude          |
| F.5  | As a user, my brand kit comes out as a guidelines document a studio would hand over, on screen and as a PDF, made the same way every time and checked | R1  | new (owner, 2026-12-14; the full-flow run wrote one by hand) |
| F.6  | As a person, I see how a design changed from round to round, with the notes behind each change, and can go back                                       | R1  | new                                                          |
| F.7  | As a person, I pick a part of a page and see it done other ways in place, and choose or combine them                                                  | R1  | new                                                          |
| F.8  | As a person, I make one component on my design system, try it in every state, and keep it                                                             | R1  | new                                                          |
| F.9  | As a person, I see any page, deck, component or part of my kit still or live, and can replay its motion                                               | R1  | new                                                          |
| F.10 | As a person, I play with a design in the page, with controls made for it and small edits by hand, and keep what I like                                | R1  | new                                                          |
| F.11 | As a person, I ask and see Claude's work arrive in the page I'm looking at, without saving or reloading                                               | R1  | new                                                          |

### G. Prove it

| #        | Story                                                                                                                                                             | Row | Status                                                                                                  |
| -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | --- | ------------------------------------------------------------------------------------------------------- |
| G.1      | As an agent, I check contrast, and any failure comes with the nearest passing fix                                                                                 | WS  | carried over                                                                                            |
| G.2      | As a developer, a local check finds hard-coded values and off-system tokens in my code, with exact fixes                                                          | R1  | carried over                                                                                            |
| G.3      | As a developer, rendered checks (text size, targets, line length, contrast) run in my browser, locally                                                            | R1  | carried over                                                                                            |
| G.4      | As a user, every check says what it didn't cover, so "nothing found" never passes for "clean"                                                                     | R1  | carried over                                                                                            |
| G.5      | As a user, my slides and images are checked against the same floors and kit (contrast, text size, on-system colour)                                               | R1  | new                                                                                                     |
| G.6      | As a developer, the local checks enforce my recipe's constraints (for example tabular numbers on money)                                                           | R1  | new                                                                                                     |
| G.7      | As a user, a check says whether a screen follows the pattern it cites (required states and steps present)                                                         | R2  | new                                                                                                     |
| G.8      | As a developer, a check tells me when a page throws on load or leaves a chart empty                                                                               | R1  | new, spike-backed (a third of chart pages drew nothing; caught 16 of 16)                                |
| G.9      | As a developer, a check finds edges a few pixels off an alignment line that three or more elements share                                                          | R1  | new, spike-backed (94% held-out recall)                                                                 |
| G.10     | As a developer, every build gets one render-and-fix pass with the located findings from the checks, and the named defaults with no recorded reason are among them | R1  | carried over (Prism's render-and-fix and tells); spike-backed (defects 66 vs 185, tells 0 vs 26)        |
| G.12     | As a developer, Claude sets up guards in my project's own lint, tests and CI, picked for my stack and stakes, so the design holds after the session ends          | R1  | new (story-map review 2026-12-19)                                                                       |
| ~~G.11~~ | ~~As a developer, Claude can't call a UI build finished while acceptance tests from my stories fail, unless it stops with a question only I can answer~~          | R1  | rejected by the owner 2026-12-11: a clear definition of done (B.5) and small tasks were enough in evals |

### H. Keep it and pick it up later

| #   | Story                                                                                                                  | Row | Status                    |
| --- | ---------------------------------------------------------------------------------------------------------------------- | --- | ------------------------- |
| H.1 | As a user, my kit, recipe, decisions and reasons live in my repo, and a fresh session answers "why did we choose this" | R1  | carried over (recipe new) |
| H.2 | As a user, accepting a proposal needs my own words, never "the checks pass"                                            | R1  | carried over              |
| H.3 | As a user, Claude tells me which facts are missing from my system                                                      | R1  | carried over              |
| H.4 | As an agent picking up a project, a project map says where its tokens, components, pages, routes and theme files live  | R1  | new                       |

### I. Share and hand off

| #   | Story                                                                             | Row | Status       |
| --- | --------------------------------------------------------------------------------- | --- | ------------ |
| I.1 | As a developer, I get Tailwind, CSS variables or DTCG tokens written into my repo | R1  | carried over |
| I.2 | As a user, Claude builds a docs site for my system from the repo alone            | R2  | new          |
| I.3 | As a designer, I get a file I can import into Figma                               | R2  | new          |

### J. Grow the library (curator)

| #   | Story                                                                                                                                                 | Row | Status         |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------- | --- | -------------- |
| J.1 | As the curator, I add or change a pattern, and the retrieval and agent evals show whether answers got better before it publishes                      | R1  | new            |
| J.2 | As the curator, a pattern's links to other facets are validated (no dangling ids, no contradictions) before it publishes                              | R1  | new            |
| J.3 | As the curator, I see which jobs people asked for with no matching pattern                                                                            | R2  | new            |
| J.4 | As the curator, every entry is our own synthesis of several sources with its sources recorded, and a check refuses copied wording before it publishes | R1  | new (ADR 0012) |

### K. Run the service (admin and operator)

| #   | Story                                                                                                     | Row | Status |
| --- | --------------------------------------------------------------------------------------------------------- | --- | ------ |
| K.1 | As an admin, I see health, latency, errors and spend; the service pauses rather than billing past the cap | R1  | new    |
| K.2 | As an operator, I find a failing request from the reference id a user sends me                            | R1  | new    |
| K.3 | As an operator, I roll back a bad release in under a minute                                               | R1  | new    |

### L. Learn from use

| #   | Story                                                                                                              | Row | Status |
| --- | ------------------------------------------------------------------------------------------------------------------ | --- | ------ |
| L.1 | As the curator, anonymous counts of which checks fire and which patterns are retrieved shape the next library work | R2  | new    |

### M. Understand and decide

Every making skill starts here ([ADR 0022](../docs/adr/0022-swash-encodes-the-what.md)): what the design must get
across, to whom, one beat or moment at a time, and which calls are the person's.

| #    | Story                                                                                                                                                            | Row | Status                                                        |
| ---- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- | --- | ------------------------------------------------------------- |
| M.1  | As a person asking for a design, Claude decides what it must get across, to whom, and what each slide, frame, section or screen is for, before any look          | R1  | new (done)                                                    |
| M.2  | As a person, every element in my design has a job for this audience, and what Claude cut is listed with its reason so I can ask for it back                      | R1  | new (done)                                                    |
| M.3  | As a person who can't drag, hover or make precise gestures, I get a way that works for me, and nobody else gets a second path they don't need                    | R1  | new (done)                                                    |
| M.4  | As a person who chose a bold aesthetic, my design is plainly that aesthetic and still professional: the look is spent where it serves and holds back elsewhere   | R1  | new (done)                                                    |
| M.5  | As a person asking for a deck, an image, a report or a screen, Claude knows what a good one does in that medium and looks at every picture it makes              | R1  | new (done; pictures ready)                                    |
| M.6  | As a person making a product's designs one at a time, what Claude learned about my audience stays in my repo, so the next design starts from it                  | R1  | new                                                           |
| M.7  | As a person, I understand the calls that shape my design and make the ones that matter, seeing the options and their trade-offs                                  | R1  | new                                                           |
| M.8  | As a person, the design's depth matches its stakes (a quick sketch stays light, a brand launch gets the full discussion), and a prototype's shortcuts are marked | R1  | new                                                           |
| M.9  | As a person, each design states its goal, audience and success, and is reviewed against them: a design that looks good but misses its goal is a miss             | R1  | new (the vision's "on purpose" measure; no card yet: an eval) |
| M.10 | As a person, my design is built on an idea of its own, as quiet or as loud as my brief asks, and a plain design stays plain                                      | R1  | new                                                           |

## MVP slices

Each slice is a cut line across the map: the thinnest addition a user or operator can see working end to end,
built on the slice above it. One iteration delivers one slice. The release rows (R0, R1, R2) above say how
finished; the slices say in what order. Each card names its slice.

| Slice                                  | Outcome someone can see                                                                                                                                                                                                                                                                  | Stories and qualities                                        | Status                                                                                                                                               |
| -------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| **MVP0** Walking skeleton              | Seven tools answer over REST and MCP on a laptop; CI checks every push                                                                                                                                                                                                                   | C1 (one tool), C2, D1 (pairs), E1 (search); Q6, Q9, Q13, Q14 | Done 2026-12-08                                                                                                                                      |
| **PL1** The plugin and a clean library | A developer installs the Swash plugin from this repo, Claude writes a design package and builds against it, an eval shows whether it beats plain Claude, and every library entry passes the originality check                                                                            | A.3, B.5, J.4; Q12                                           | Done, except its eval (runs at the end of the MVP)                                                                                                   |
| **IM** Initial MVP, local first        | The plugin runs a local Swash server built from one registry (ADR 0015) with Prism's design folder, checks, system tools, surfaces and staged skills, so a developer gets the whole local product with nothing to install; the hosted server with OAuth serves the same pure tools later | A.3, B.1, B.4, C.2, D.3, E.4, F.1, G.2, G.3, H.1             | Done                                                                                                                                                 |
| **MP** Every medium, at Prism's depth  | Every design stage runs for real, and each medium (web, web app, app, deck, social image, poster, logo, video, site icons and link previews, printed pieces, explainer image) gets a finished, checked result from the plugin, with skills and knowledge at least as deep as Prism's     | B.1, C.2, C.7, D.3, E.3, E.4, E.6, F.1                       | Done; the `document` medium added 2026-12-19, `poster` 2026-12-24, `logo`, `video`, `site-identity` and `printed-piece` 2026-12-25                   |
| **PL2** Designs from the plugin        | From a brief, Claude in the plugin builds one real page in the user's own front-end stack (tested: React, Tailwind, shadcn), with the aesthetic as the library's theme and the sector's protected zones in the library's components, running and passing a quick design check            | C.7, E.3, G.5                                                | Done                                                                                                                                                 |
| **PL3** Design system and brand kit    | From all the design information (brief, aesthetic, sector, media), Claude builds the project's design system and brand kit: tokens, components and their states, written into the repo; directions to choose between                                                                     | C.2, D.3, E.4, B.6, D.7, F.5, M.1-M.8, B.7, D.8              | In progress (I06, designs chosen on purpose)                                                                                                         |
| **PL4** Decks                          | Slides from the same kit, with a storytelling arc for each deck type                                                                                                                                                                                                                     | E.3, E.6, G.5                                                | Done                                                                                                                                                 |
| **LR** Release the local plugin        | A developer adds this repo's marketplace, installs Swash and designs with it on their own machine, with no account and no network; a clean install answers every tool, and the repo is safe to make public (ADR 0021, owner 2026-12-15)                                                  | A.3; Q4, Q12                                                 | In progress (I06): 0.1 accepted 2026-12-26 and on `main`; not public yet                                                                             |
| **MVP1** Live and observable           | The service runs on Cloud Run, deployed by the pipeline, locked to everyone; any request can be found from its reference id; spend can't run away                                                                                                                                        | X1, X2, X5, H2; Q3 (baseline), Q7, Q8, Q10                   | R2, icebox (2026-12-15)                                                                                                                              |
| **MVP2** Approved users connect Claude | An approved person adds one URL to Claude, signs in once, and uses the tools; the admin approves and revokes                                                                                                                                                                             | A1, A2, A3, B1; Q4 (tokens), X6                              | R2, icebox (2026-12-15)                                                                                                                              |
| **MVP3** Tools that check each other   | Scales, focus ring and a contrast matrix whose failures come back as findings Claude can act on, and are logged                                                                                                                                                                          | C3, D1 (matrix), D2, E1 (passages); X4                       |                                                                                                                                                      |
| **MVP4** Kits that persist             | A user saves a kit, finds it again in Claude, checks CSS against it and exports tokens; nobody sees another's kit                                                                                                                                                                        | F1, F2, G1 (sync first); Q4                                  | Superseded by ADR 0009: kits live in the user's repo. Re-cut 2026-12-10: check CSS and token export moved to PL1, in the plugin; saved kits iceboxed |
| **MVP5** Run it at the SLO             | Dashboard, one-minute rollback, a load test and a game day against the SLOs                                                                                                                                                                                                              | H1, H3, I1, X3; Q1, Q2, Q8                                   | R2, icebox (2026-12-15)                                                                                                                              |
| **Later** (R2)                         | DPoP for MCP clients, harvested eval cases (opt-in only, after the privacy policy), palette from an image, icon search, slide themes                                                                                                                                                     | B3, I2, C4, G1 (async); Q11                                  | Icebox                                                                                                                                               |

**2026-12-15:** the local plugin is the first release (R1, slice LR, ADR 0021). MVP1, MVP2 and MVP5 move to R2,
with their cards in the icebox; the order below them is unchanged for when R2 starts.

**Why production comes second, before sign-in:** a deployed, observable, cost-capped service is the base every
later slice ships onto, and each later slice is then proved in production, not only on a laptop.

---

# Part 2: Architecture

## Quality-attribute scenarios

Each scenario has six parts: **source**, **stimulus**, **environment**, **artifact**, **response** and **measure**. Every one gets a fitness function that runs somewhere automated.

| #   | Attribute              | Scenario                                                                                                                                                         | Measure                                                                                               | Fitness function (where it runs)                                                                             | Row |
| --- | ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ | --- |
| Q1  | Scalability            | A spike of 50× normal traffic hits the generators within 1 minute, in production                                                                                 | p95 under 500 ms, errors under 0.1%, instances scale out and back                                     | k6 spike test against the local lab (on every pull request, small) and staging (nightly)                     | R1  |
| Q2  | Availability           | One instance dies mid-traffic                                                                                                                                    | No request lost beyond retries, recovered in under 30 s                                               | Chaos test: kill a container in the lab, then the game day                                                   | R1  |
| Q3  | Performance            | Tool calls over a month, cached or not                                                                                                                           | p95 under 500 ms at the server; 99.9% succeed. Cached calls tracked separately and expected far lower | Latency check in the load test, and a dashboard SLO                                                          | R1  |
| Q4  | Security: isolation    | Any token tries another user's account or access data (requests, clients, tokens), through every front door and tool. The server holds no design data (ADR 0009) | 0 leaks                                                                                               | A token matrix generated from the tool registry, so new tools are covered automatically (every pull request) | R1  |
| Q5  | Security: tokens       | A stolen DPoP-bound token is replayed from another machine                                                                                                       | Refused 100% of the time                                                                              | An integration test with a second key and a replayed proof ID (every pull request)                           | R1  |
| Q6  | Security: supply chain | A pull request adds an unpinned action or a secret                                                                                                               | Blocked before merge                                                                                  | Lint the workflow files for actions without SHA pins; secret scan with push protection                       | R0  |
| Q7  | Cost                   | Abuse or a runaway loop                                                                                                                                          | Spend never exceeds the cap; service paused, not billed                                               | Spend cap in Terraform, a rate-limit test, and an alert at 50% of budget                                     | R0  |
| Q8  | Deployability          | A bad release reaches the canary                                                                                                                                 | Detected by smoke tests and rolled back automatically, under 2 minutes                                | The pipeline's canary step, with a release deliberately broken during the game day                           | R1  |
| Q9  | Modifiability          | Adding a new generator                                                                                                                                           | Appears on the web, REST and MCP from one registry entry; time to first tool under 2 hours            | A registry conformance test: every tool has a schema, a pinned output and isolation coverage                 | R1  |
| Q10 | Observability          | Any request                                                                                                                                                      | 100% of requests have a trace with user, client and tool; 0 content in logs                           | A log-shape test that rejects fields outside an allowlist; a sampling check on staging                       | R1  |
| Q11 | Reproducibility        | The whole environment deleted                                                                                                                                    | Rebuilt from Terraform with one command, under 30 minutes                                             | A scheduled destroy-and-rebuild of staging                                                                   | R2  |
| Q12 | Quality                | A new Claude model or a skill change                                                                                                                             | First-pass gate rate doesn't fall beyond its confidence interval                                      | Agent evals (budget-capped, nightly and on skill changes)                                                    | R1  |
| Q13 | Retrieval quality      | A change to documents or search                                                                                                                                  | recall@5 stays at or above the baseline                                                               | Retrieval eval (every pull request)                                                                          | R1  |
| Q14 | Dependency direction   | Code changes                                                                                                                                                     | Modules never import each other; core never imports a front door                                      | Dependency-cruiser rules (every pull request), as in Prism                                                   | R0  |

## Architecture stories (operator and platform work)

| #   | Story                                                                                                                            | Row              | Scenario |
| --- | -------------------------------------------------------------------------------------------------------------------------------- | ---------------- | -------- |
| X1  | As an operator, every merge to `main` deploys a canary that gets traffic only after smoke tests pass                             | R0 skeleton / R1 | Q8       |
| X2  | As an operator, all infrastructure comes from Terraform, and nothing is created by hand                                          | R0               | Q11      |
| X3  | As an operator, I can reproduce a production spike locally with N replicas behind my own load balancer                           | R1               | Q1, Q2   |
| X4  | As a platform owner, adding a tool takes one registry entry, and tests fail if it lacks a schema, a pin or isolation coverage    | R1               | Q9, Q4   |
| X5  | As an admin, a budget alert reaches me at 50%, and the cap pauses the service at 100%                                            | R0               | Q7       |
| X6  | As an operator, I decide between server nonces and a Firestore replay store with a measured spike, recorded in a decision record | R1               | Q5       |

---

## Where each kind of test runs

| Stage              | What runs                                                                                                                                                                            | Cost                                |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------- |
| Pre-commit         | format, lint, secret scan                                                                                                                                                            | free                                |
| Every pull request | unit and property tests, Gherkin scenarios (@unit, @integration, @security), registry conformance, dependency rules, retrieval eval, a small k6 test in containers, `terraform plan` | free (GitHub Actions)               |
| Merge to `main`    | build, deploy the canary at 0% traffic, smoke tests and @e2e, shift traffic in steps                                                                                                 | inside the free tier                |
| Nightly            | agent evals (about 10 briefs, budget-capped), a full spike test on staging                                                                                                           | a few dollars of Claude API, capped |
| Game day (Day 6)   | kill instances, break a release, replay a stolen token, flood requests, then a postmortem                                                                                            | free                                |

## Traceability

Each story and scenario ID (A1, Q4 and so on) appears in:

- the feature file's tags
- the test names
- the decision records it touches
- the dashboard panel that watches it

You can then walk from a requirement to the story, the test and the evidence, and a failing check points back to the story it protects.

## Open questions before locking in

0. **Decided 2026-12-08:**
   - **Availability:** 99.9% a month. The error budget is about 43 minutes, or 0.1% of requests.
   - **Latency:** p95 under 500 ms at the server for tool calls.
   - Q1 and Q3 use these numbers.
   - **Watch:** cold starts on a service that scales to zero count against p95. Measure them in the first load test before deciding whether to pay to keep one instance warm.
1. **The SLO numbers** (300 ms p95, 0.5% errors) were placeholders, replaced by item 0. There's no industry-wide standard; teams set targets from user needs and a measured baseline. Reference points to reason from:
   - Nielsen's response-time limits: 0.1 s feels instant, 1 s keeps flow, 10 s holds attention.
   - Google's Core Web Vitals for the web pages: INP 200 ms or less, LCP 2.5 s or less.
   - The model's own turn time (seconds), which sets how much latency a tool call can use without anyone noticing.
   - The "nines" table: 99.5% allows about 3.6 hours down a month, and 99.9% about 43 minutes.

   Set the real numbers from the first load test, and record the reasoning.

2. **Sharing kits between users** isn't on this map yet. If it's added, tenant isolation becomes sharing with permissions, which is a much larger story.
3. **Consent for harvesting failures into evals** (I2) needs a short privacy note before R2.

---

# Appendix: draft 2 behaviour map (superseded 2026-12-09)

Kept only because existing cards and the older slices still cite these ids. It assumed kits and exports on the
server, which the vision drops. The slices are now in Part 1; this appendix is deleted once no card or slice
cites it.

### Draft 2 stories

| #   | Story                                                                                                           | Row                         | Shows                             |
| --- | --------------------------------------------------------------------------------------------------------------- | --------------------------- | --------------------------------- |
| A1  | As a prospective user, I sign in with Google and request access, so I can be approved                           | R1                          | Responsible AI: access management |
| A2  | As an admin, I approve or decline requests from a queue, so only people I trust use the service                 | R1                          | Human oversight                   |
| A3  | As an admin, I revoke a user, and their tokens stop working at once                                             | R1                          | Auditability, security            |
| B1  | As an approved user, I add one server URL to Claude, sign in once, and see the tools                            | R1                          | MCP, OAuth                        |
| B2  | As an approved user, I see which clients are connected and can disconnect any of them                           | R1                          | Access management                 |
| C1  | As a user, I generate a palette in the browser that meets the contrast floor                                    | R0 (one tool) / R1          | Tools, web front door             |
| C2  | As an agent, I call the same generator over MCP and get exactly the same result for the same inputs             | R1                          | One core, several front doors     |
| C3  | As a user, I generate type and spacing scales and a focus ring                                                  | R1                          |                                   |
| D1  | As a user or agent, I get a contrast matrix for a set of colours, with each failing pair and a suggested fix    | R1                          | Quality controls                  |
| D2  | As an agent, when my output fails a gate, I get a finding I can act on, and the firing is logged                | R1                          | Evaluation, gates                 |
| E1  | As an agent, I search the design knowledge and get the best few passages with their sources                     | R1                          | Retrieval                         |
| F1  | As a user, I save a kit and find it again in the browser and through Claude                                     | R1                          | State, tenant isolation           |
| F2  | As a user, I can never see or change another user's kits                                                        | R1                          | Multi-tenancy                     |
| G1  | As a user, I export a kit as Tailwind, CSS or tokens and get a download when it's ready                         | R1                          | Async processing                  |
| H1  | As an admin, I see usage, errors, latency and spend per user on one dashboard                                   | R1                          | Observability, cost               |
| H2  | As an operator, I find a failing request from the reference ID a user sends me                                  | R1                          | Supportability                    |
| H3  | As an operator, I roll back a bad release in under a minute                                                     | R1                          | Release engineering               |
| I1  | As an admin, I see which gates fire most, and whether the first output passes every gate more often after a fix | R1                          | Post-release improvement          |
| I2  | As an admin, a gate firing in production becomes a test case, with the user's consent                           | R2                          | Compounding evals                 |
| C4  | As a user, I build a whole design system on the website                                                         | R2                          |                                   |
| B3  | As a user of a client that supports DPoP, my tokens are bound to my client's key                                | R1 (web) / R2 (MCP clients) | Token security                    |

### Behaviour scenarios (examples; each feature file holds the full set)

```gherkin
Feature: Approval-only access
  @integration @security
  Scenario: An unapproved user cannot call tools
    Given Dana has signed in and requested access
    And Dana has not been approved
    When Dana's client calls the "palette" tool
    Then the call is refused as unauthorised
    And no tool code runs

  @integration @security
  Scenario: Revocation takes effect at once
    Given Sam is approved and has a valid token
    When the admin revokes Sam
    Then Sam's next tool call is refused
    And the refusal is recorded with Sam's user ID and the trace ID
```

```gherkin
Feature: Same tool, same result, every front door
  @integration
  Scenario Outline: A generator gives identical output on the web, REST and MCP
    Given the palette inputs <inputs> and seed 42
    When the palette is generated through <door>
    Then the result matches the pinned output for those inputs
    Examples:
      | inputs              | door |
      | brand #2D6CDF, calm | web  |
      | brand #2D6CDF, calm | REST |
      | brand #2D6CDF, calm | MCP  |
```

```gherkin
Feature: Tenant isolation
  @integration @security
  Scenario: A kit ID from another tenant looks like it does not exist
    Given Ana owns kit "k1"
    When Ben's client asks for kit "k1"
    Then Ben gets "not found"
    And the answer is the same as for a kit that never existed

  @integration @security
  Scenario: A tenant ID in tool arguments is ignored
    Given Ben's client calls "get_kit" with arguments naming Ana's tenant
    Then the call runs as Ben's tenant
    And Ana's kits are not read
```

```gherkin
Feature: Gates catch what they should
  @unit
  Scenario: A failing contrast pair fires the floor gate
    Given text #777777 on background #FFFFFF at body size
    When the contrast gate runs
    Then it fires with the rule "text-contrast-floor"
    And it suggests the nearest colour on the same hue that passes

  @unit
  Scenario: Every generated palette meets the floor for any seed
    Given 1,000 random seeds and brand colours
    When palettes are generated
    Then no palette pair used for text fails the contrast floor
```

```gherkin
Feature: Export runs once even when retried
  @integration
  Scenario: A duplicate export request does not make a second job
    Given Ana requests an export with idempotency key "x9"
    When the same request arrives again
    Then exactly one export job exists
    And both requests return the same job ID

  @integration
  Scenario: A job that keeps failing lands in the dead-letter queue
    Given the export worker fails a job 5 times
    Then the job is moved to the dead-letter queue
    And an alert names the job and its trace ID
```

```gherkin
Feature: Supportability
  @e2e
  Scenario: A user's reference ID leads to the failing request
    Given a tool call fails and the user sees "ref 4f2a"
    When the operator searches traces for "4f2a"
    Then the trace shows the user, the client, the tool, the failing step and the error
    And it contains no kit contents, prompts or tokens
```
