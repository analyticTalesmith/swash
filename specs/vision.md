# Swash: vision

Status: approved 2026-12-09; updated 2026-12-10 with the spike results ([ADR 0010](../docs/adr/0010-design-quality-from-routed-context-and-checks.md)); updated 2026-12-16 to lead with the what ([ADR 0022](../docs/adr/0022-swash-encodes-the-what.md)). Owner-owned. Specs, cards and architecture serve this document; a change to it goes
through the owner and a decision record.

## In one sentence

**Swash helps anyone designing with Claude make things that work for the people they're for: interfaces, decks
and images designed on purpose, not generated from averages.** It gives Claude what a good designer knows first
(how to understand the audience, the goal and the problem, the UX laws and frameworks that apply, and what success
looks like in each medium), then a pattern library, deterministic tools to get the numbers right, and checks to
prove it. All of it works inside Claude, and the work stays in your repo.

## The problem it removes

- **Claude designs before it understands:** asked for a page, it reaches for a look. It rarely asks what the page
  must communicate, who it's for, how they'll meet it, or what would count as success, so a good-looking result
  can still miss the job.
- **Claude designs from averages:** the hero with three cards, the purple gradient, the same settings page
  every time. It has no library of how good products solve this exact job, in this domain. In the spikes, 10 of
  12 plain pages took the same common structure for the job, even though each page looked good on its own.
- **Claude guesses at numbers:** contrast, spacing, type steps, states, focus rings.
- **Claude can't judge its own output,** and "looks right" isn't "passes". In the spikes, a third of chart pages
  threw on load and drew nothing, and no model noticed.
- **Claude misses domain norms and picks the wrong chart** when the brief leaves the decision open.
- **The work is lost between sessions:** decisions, reasons and feedback.

## One product, two halves

Swash and Prism are one product ([ADR 0009](../docs/adr/0009-swash-and-prism-are-one-product.md)):

- **The local half (Prism's engine, shipped in the Swash plugin)** does everything that touches the user's
  files: checks of code and rendered pages against the kit, reading and writing the `design/` folder, and the
  skills that run the design stages. The user's code never leaves their machine.
- **The hosted half** does what is better shared:
  - **One curated pattern library, updated for every user at once.** It is too large for context and is
    retrieved by job.
  - **Deterministic generators**, which take small values (colours, ratios) as input.
  - **Interactive design surfaces inside Claude** (MCP Apps): the kit board, tuning sliders with live contrast
    gates, the contrast matrix, colour-vision previews.
  - **Working in claude.ai chat and Desktop** with no terminal.

**The rule:** the server holds no user design content and makes no model calls. Kits, briefs, recipes and
decisions live in the user's repo. Claude does the work with the user's own files, git and credentials.

## The pattern library

The seed is Prism's corpus: 77 UX documents, 121 aesthetics, and lenses, registers and media profiles. Swash
structures it into seven kinds of entry:

| Kind                                 | Answers                                                      | Examples                                                                              |
| ------------------------------------ | ------------------------------------------------------------ | ------------------------------------------------------------------------------------- |
| **Component patterns**               | anatomy, variants, states, keyboard, accessibility, pitfalls | combobox, data table, toast, tree view                                                |
| **Interaction patterns**             | behaviour over time                                          | optimistic update, undo, drag to reorder, hold to confirm, inline edit                |
| **Page and layout patterns**         | structure and reading order for a page type                  | settings, dashboard, list-detail, pricing, auth                                       |
| **User-flow patterns**               | steps, branches and failure paths of a job                   | onboarding, invite a teammate, checkout, send money, recover an account               |
| **App patterns**                     | how a kind of product is organised                           | admin console, marketplace, chat app, editor, analytics                               |
| **Media patterns**                   | layouts and structures for non-app media                     | slide layouts and deck structures, social and marketing images, documents and reports |
| **Aesthetics, registers and lenses** | the look and voice that fit the brand and job                | the existing Prism corpus                                                             |

The library leads with the what: understanding the audience, communication goals per medium, UX laws and
frameworks with when they apply, and flows and failure states. Aesthetics serve a job, and each says which jobs
and audiences it suits ([ADR 0022](../docs/adr/0022-swash-encodes-the-what.md)).

Every entry has a stable id, structured fields, and sources. The fields are the job it serves, when to use and
when not to, anatomy, states, flow steps, accessibility, common AI mistakes and related entries. Retrieval
works **by job** ("I'm building an approval queue for admins"), and returns the pattern, its flows and its
components together, with ids the agent cites and the checks can verify against.

## How Swash steers Claude: understand, route, compose, check

What the 2026-12-09/10 spikes showed ([ADR 0010](../docs/adr/0010-design-quality-from-routed-context-and-checks.md)):
**structured knowledge, chosen by code for the job, plus checks in code**. Adjectives, creativity procedures,
and models judging their own work did not help.

0. **Understand.** Before any style: the goal and what the design must communicate, the audience and what we
   need to know about them, how they'll meet it (glanced at, presented, read, used) and on what device, the
   problem each flow, feature or chart solves, and observable success. Written once per project in the brief and
   its user stories, as goals and Given/When/Then outcomes; a stated assumption can stand in when the person
   wants speed ([ADR 0022](../docs/adr/0022-swash-encodes-the-what.md)).
1. **Route.** Code reads the brief's **medium** and **screen type**. The brief must carry the brand feel, subject
   and domain too, because those inputs did more than any creativity procedure.
   - **Medium:** web page, app screen, deck, social image, document, email. The medium picks a thin skill.
   - **Screen type:** the job the page or screen does. It picks a **screen-type guide** from the library.
     - **What a guide covers:** how the screen works for the person's mind, not how it looks:
       - the job to be done
       - context of use
       - what the user already knows
       - the information hierarchy
       - cognitive load
       - flows and states
       - the reading pattern
       - room for expression
       - observable success and failure
     - **The job sets how far the aesthetic may go:** a clinic operations dashboard is restrained, while a
       children's museum site can be wild and still serves exploring.

     Screen types, for example:
     - **web:** landing, pricing, product detail, checkout, sign-in, search results, docs, help centre, 404
     - **reading:** article, essay, blog post, case study, newsletter
     - **browsing:** blog index, archive, product listing, category page, directory
     - **app:** dashboard, data-dense table, list-detail, kanban, calendar, inbox, chat, editor, settings,
       permissions, wizard, onboarding, empty and loading states
     - **decks and documents:** talk, read-alone, pitch, teaching, report, one-pager
     - **social:** announcement, quote, data point, carousel
2. **Compose.** Each medium skill is built from shared modules, written once:
   - floors
   - the chart-form chooser
   - storytelling arcs by deck type
   - structure skeletons, picked by seed so repeated builds vary
   - the facet recipe's domain norms
   - the project's taste ledger

   There is no single super-prompt: a build sees only what its medium and screen type need.

3. **Check.** One render-and-fix pass with located findings from code:
   - floors, and named defaults that need a reason
   - crashed or empty charts
   - near-miss alignment
   - deck checks
   - the recipe's constraints

   Checks report and warn. Guidance on where things go is a default, not a wall, so organic, human typesetting
   stays possible.

4. **Choose.** Directions and finished pages are picked by a person, never scored by a model.

## Facets that compose (the differentiator)

Claude alone designs from one blurred average of "an app". Swash breaks a design into **independent facets**,
grounds each in the library, and **composes** them. Where facets pull against each other, it names the tension
and how to resolve it. "Edtech × learning platform × hub-and-spoke × calm editorial" should look and behave
unlike "fintech × trading dashboard × command-first × dense technical".

| Facet                      | What it decides                                                     | Examples                                                                                                                    |
| -------------------------- | ------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| **Domain**                 | norms, risk moments, trust signals, regulation, vocabulary, density | fintech, edtech, health, B2B SaaS, devtools, e-commerce, media, public sector                                               |
| **Product archetype**      | the product's shape and core loop                                   | dashboard, admin console, marketplace, editor, messaging, learning platform, content site, slide deck, social image, report |
| **Navigation model**       | how people move and keep their place                                | sidebar and workspace, top tabs, hub and spoke, stepper, command-first, bottom tabs, linear or branching deck               |
| **Flows and interactions** | steps, branches, failures; behaviour over time                      | onboarding, checkout, send money; undo, optimistic update, hold to confirm                                                  |
| **Components**             | anatomy, states, keyboard, accessibility                            | data table, combobox, toast                                                                                                 |
| **Aesthetic and register** | look, voice, expressiveness                                         | the aesthetics, registers and lenses                                                                                        |
| **Medium**                 | the canvas and its limits                                           | web, mobile, slides, social, document                                                                                       |

**Composition rules live in the entries.** Each entry declares typed links to entries in other facets:
"requires", "suggests" or "conflicts with". Together they make a small knowledge graph. For example:

- Fintech requires tabular numerals for money, never colour alone for gain or loss, and a confirm step on
  transfers.
- A playful aesthetic conflicts with a dense data-table archetype unless it's confined to empty states and
  signature moves.

**Composing produces a design recipe,** saved in the repo next to the brief. It holds:

- the chosen entries per facet, with ids
- each tension and how it is resolved
- the machine-checkable constraints the local checks enforce
- citations

Later sessions build from the recipe. Swapping one facet shows what changes and why.

**What the spike found (2026-12-09):**

- The composed recipe met domain norms on 26 of 26 checks, against 20 of 26 for plain documents, using about
  43% fewer tokens.
- It was inconclusive on taste.
- It was one small spike, and its records are kept in the private repo.

So the facet model goes ahead **for correctness**: domain norms, constraints and the recipe as the record of
why. Its claim on looks stays open. Prism's old opinion engine, which blended aesthetics as numbers, tied plain
documents at twice the cost and was retired. Every new piece of knowledge still has to win on an eval before it
scales.

## Who it serves

| Person                                                         | Wants                                                                         |
| -------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| **Developer or small team without a designer** (first persona) | Staff-designer craft by default, without learning design                      |
| **Designer working with Claude**                               | Their decisions followed; fast exploration; to see and tune the system by eye |
| **Maker in claude.ai chat** (no repo, no terminal)             | A kit, page or prototype that looks professional, from a conversation         |
| **Agent** (the user's Claude)                                  | Small, exact answers: which pattern, which token, does it pass                |
| **Library curator** (the owner)                                | To add and improve patterns, and prove each change helps                      |
| **Admin and operator** (the owner)                             | To know who's in, what it costs and whether it's healthy                      |

**In the first release, trade-offs favour the developer.** Scope covers UI plus slides and media.

## How we'll know it helps

- **On purpose:** each design states its goal, audience and success, and a reviewer judges it against them. A
  design that looks good but misses its stated goal counts as a miss.
- **Rarely worse, usually preferred:** in a blind comparison on the same briefs, Claude with Swash is rarely
  ranked below Claude alone, and is preferred more often than not. Judges are the owner and
  calibrated reviewers, never a model alone.
  - The 2026-12-10 combined spike came first or tied first on 7 of 8 briefs, but was above plain on only 4.
  - Plain Sonnet already looks good, so the clearer wins are the measures below.
- **Correct:** no crashed or empty charts, the right chart form for the data relationship, and domain norms met.
- **Distinct:** different facet combinations produce visibly different results (Prism's variety criterion S4),
  and repeated builds of one brief vary in structure. Skeletons gave 3× the variety of plain Claude.
- **Professional:** zero floor failures (contrast, text size, targets, reduced motion) on pages, slides and
  images built with Swash.
- **On-system:** zero hard-coded values or invented components.
- **Pattern-true:** the required states and flow steps of every cited pattern are present.
- **Resumable:** a fresh session answers "why did we choose this" and "what's still open" from the repo alone.
- **Cheap to run:** it runs inside the cloud free tier at the expected number of approved users.

Prism's success criteria S1-S9 carry over for the local half.

## Not doing

- Not a canvas or a Figma replacement.
- Not hosting anyone's code, kits or designs.
- Not making model calls on the server.
- Not giving one "taste score": checks report defects and coverage, and taste stays with a person.
- Not using adjective prompts, "be creative" procedures or model self-critique as quality levers. Each was
  tested and lost to plain Claude or a structured alternative.
- Not writing to anyone's GitHub, Figma or other accounts. Claude hands off through the user's own tools.
