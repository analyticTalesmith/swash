# Source map: where Swash's code and knowledge come from

Status: revised 2026-12-10 for ADRs 0009 to 0012, and 2026-12-12 for ADR 0015.

Swash is built mostly from code that already exists in sibling repositories by the same author (MIT). This
page says where each piece lives, at which commit, and how to bring it in. Paths are relative to the **main**
checkout, so the source repos are expected next to it (`../themeworks`, `../prism`, `../mcp-cimd-remote-auth`).
From a worktree, the main checkout is the parent of `git rev-parse --path-format=absolute --git-common-dir`.

**The source repos are read-only from here.** Read them, copy from them through the procedures below, and never
edit, commit to, or switch branches in them from a Swash session.

## The repos

| Repo | Use it for | Branch and pinned commit |
| --- | --- | --- |
| `../themeworks` | The colour and token engine (vendored), the MCP micro-tool registry, the design-tools backlog | `main` at `4a7aa7b` (what's vendored now) |
| `../prism` | The type scale (ported), the knowledge corpus (copied; its sources must now be registered and checked before publication, ADR 0012), and the local engine for the plugin: static CSS checks, rendered detectors, the `design/` folder model and the staged skills, ADR 0015 | `main` at `e84c223` |
| `../mcp-cimd-remote-auth` | OAuth 2.1 with PKCE and CIMD, JOSE, audit logging, for the R1 sign-in work | `main` at `f0a3d16`. The working branch `feature/stdio-bridge` (`875d24b`) is ahead; check which one the code you need is on |

If a repo's head has moved past the pinned commit, update deliberately: copy from the new commit and record it
here and in `packages/engine/vendor/README.md`.

## Where each planned tool comes from

Status words follow a dated draft audit of the tools:
- **Ready:** wrap it.
- **Extract:** untangle it first.
- **New:** write it.

### R1

| Tool | Source | Status |
| --- | --- | --- |
| Spacing scale | `../themeworks/src/lib/engine/spacing/` (Prism has a simpler `src/logic/generators/spacing.ts`; compare both first) | Ready |
| Radius scale | `../themeworks/src/lib/engine/radius/` | Ready |
| Shadow scale | `../themeworks/src/lib/engine/shadow-composer/` | Ready |
| Focus ring | `../themeworks/src/lib/engine/focus-ring/` | Ready |
| State overlays (hover, active, selected) | **Not at the pinned commit.** Removed in `bb9cf25` (web app removed). Recover it from the parent commit: `git -C ../themeworks show 0f4a63d:src/app/tools/state-overlay/lib/tokens.ts` (also `compute.ts`, `defaults.ts`) | Extract |
| Token export (DTCG, Tailwind v4, CSS) | `../themeworks/src/lib/engine/tokenGraph/` and `engine/export/` | Export jobs and bundles are superseded (ADR 0009). Writing tokens into the repo as CSS, Tailwind and shadcn came in from Prism instead, as the `project` tool of `@swash/system` (the system module, which took in token export) |
| Check CSS against the kit in the user's repo | `../prism/src/logic/checks/` (`offSystem.ts`, `cssFontSizeUnit.ts`, `cssMotionUnguarded.ts`, `staticTells.ts`) | Ready; it reads the user's files, so it runs in the plugin, not on the server (ADR 0009). It comes in with the port of Prism's local engine; server-side saved kits are superseded |
| Font pairing (Google Fonts only) | `../prism/data/knowledge/` for the reasons | New, small |
| How ThemeWorks exposes micro-tools to MCP (for comparison) | `../themeworks/mcp/src/design/registry.ts` | Reference |

### R2

| Tool | Source | Status |
| --- | --- | --- |
| Palette with semantic roles, dark mode | `../themeworks/src/lib/engine/palette/` and `engine/surfaces/` | Extract (heavy) |
| z-index scale | **Not at the pinned commit.** Recover it from `0f4a63d:src/app/tools/z-index/` (the scale logic is in its state hook; see `docs/design-tools-backlog.md`) | Extract |
| Motion presets | `../themeworks/src/lib/engine/motion/` | Ready |
| Data-viz palettes | `../themeworks/src/lib/tools/data-viz/` | Ready |
| Rendered checks (text and non-text contrast, size, targets, overflow) | `../prism/src/logic/render/detectors/` | **Brought in** at `e84c223` as `@swash/checks` (see below), whose browser build is `plugin/scripts/design-check.js` |
| Directions | `../prism/src/logic/generators/directions.ts` | **Brought in** at `e84c223` as the `generate` tool's directions draw in `@swash/system` (see below) |

Left out on purpose: gradients, mesh gradients, glass, texture, the opinion-blend engine and shadcn mapping.

### Platform work (R1)

| Need | Source |
| --- | --- |
| OAuth 2.1, PKCE, CIMD client checks | `../mcp-cimd-remote-auth/packages/oauth`, `packages/cimd`, `apps/auth-server` |
| JWT signing and verification | `../mcp-cimd-remote-auth/packages/jose` |
| Audit log shape | `../mcp-cimd-remote-auth/packages/audit` |
| Design notes and the decisions behind them | `../mcp-cimd-remote-auth/docs/living/` |

The auth server becomes its own container (see [the C4 containers view](architecture/c4.md)). Don't vendor the whole lab:
take the packages the auth server needs and record the copy as an ADR.

## How to bring code in

### Engine code from ThemeWorks
1. Copy the target's **import closure** (the file and everything it imports, transitively) into
   `packages/engine/vendor/themeworks/`, keeping its relative layout.
2. Rewrite `@/` alias imports to relative imports. Change nothing else.
3. Record the source commit in `packages/engine/vendor/README.md`.
4. Wrap the code as a `ToolDefinition` (from `@swash/registry`) in `packages/engine/src/tools/`.
5. Give it an `example` input, and add it to the engine's `tools` list in `packages/engine/src/index.ts`.

The closure copy was done by hand for the first tools. Scripting it (`tools/vendor-closure.mjs`) is a good first
task before vendoring more.

### Fixes to vendored code
Make each fix as a numbered patch in `packages/engine/vendor/PATCHES.md`, with a regression test. Patches
0001–0003 are examples.

### Small, self-contained Prism logic
Port it into `src/tools/` with a header comment naming the source file and commit (see `typeScale.ts`).

### Prism's local engine, as modules behind the local server
Prism's checks of code and rendered pages, its `design/` folder model, its system tools and pages come in as
modules in `packages/` (ADR 0015), each exporting its tools as `tools` from its index; `apps/local` composes
them (`apps/local/src/tools.ts`) and the plugin runs its build. Record the source file and commit for each
piece, as for ThemeWorks. Plugin source still imports only Node built-ins. The build in `plugin/dist/` compiles
only Swash's own code (ADR 0021): every outside package is left out, listed at an exact version in
`plugin/package.json` with its lockfile, and installed from npm by Claude Code when it installs the plugin, so the
plugin redistributes none of them. The page scripts read culori from the page, where the server (or
`plugin/scripts/design-check.mjs`) puts culori's own browser build from the installed package first.

### Prism's front doors, as the local server

`apps/local` is the local front door: a stdio MCP server and a command line in one file, compiled by esbuild into
`plugin/dist/swash-local.js` (`npm run build:local`), with its outside packages imported at run time. From `../prism` at `e84c223`:

- `src/front/mcp/main.ts` and `src/front/mcp/server.ts`: `serveStdio` with a fresh server per connection and
  errors on standard error. **Changed:** the tools are registered from the registry instead of one by one, and
  answer with their JSON result as text instead of Prism's formatted reports.
- `src/front/cli/main.ts`: `parseArgs`, usage on a mistake, exit code 2 for a usage error. **Changed:** one
  generic command per tool (`swash-local <tool> --input <json>`) instead of Prism's per-command options, and
  local tools work in the folder it was started in instead of taking a project path.
- `.claude-plugin/plugin.json`: how the plugin runs the server with `node` from `${CLAUDE_PLUGIN_ROOT}` (Swash
  declares it in `plugin/.mcp.json`).
- `docs/living/features/serve-over-stdio.feature`, `command-line-errors.feature` and
  `standalone-and-composable.feature`, and their tests, reworded for Swash's tools in `specs/features/`.
  Prism's "Lists the check tool" is covered by `serves-the-registry-over-stdio`; its bad project path became
  bad input, since a local tool's project is the folder the server was started in.

**Swash's own:** the `runs` field on each tool (`anywhere` or `local`) in `packages/registry`, the hosted
server's refusal of local tools, and the knowledge corpus embedded in the build.

### ThemeWorks' semantic families, in the colour generator

`packages/system/src/generate/semantic.ts` and the `semantic` and `collision` rows of `tables.ts` hold, from
`../themeworks` at `4a7aa7b`:

- `src/lib/engine/palette/semanticZones.ts`: each family's center, band and collision distance (success 145,
  warning 88, info 230), and the short-arc hue distance.
- `src/lib/engine/palette/uniqueness.ts`: the collision distance that widens for two saturated colors, and the
  move to the far edge of the semantic color's own family; the same check `sampler.ts` makes against the brand
  hues.

**Changed:** a semantic color that clashes picks the edge of its family with the most room from every color
placed so far, the brand first, where ThemeWorks moves away from one color at a time (so a second move could
undo the first and land on the brand); its note says when its family can't clear a clash. A grey brand or
accent (below the generator's `achromatic` chroma) moves nothing. Each family starts at its center rather than at a random hue in its band, since the colour
generator is seeded only for the accent. The pinned colors are the brand and any semantic color the person sets by
hand (`semantic.colors`): a set color is never moved, and its clash with the brand, the accent or another set color
is reported, as ThemeWorks flags two pinned colors that collide; a placed one yields to all of them and to the
accent. Danger's band is 14 to 30 around 22 (ThemeWorks: 3 to 33 around 18), because a vivid red below about 14
reads as raspberry. Each semantic color is a fill at most of the chroma the screen shows there (as `sampler.ts`
caps semantic chroma near the gamut's edge), with warning's fill at a yellow's lightness as in ThemeWorks' family
lightness band, and a text shade fitted to the text floor on the grounds. **Left out:** the named sub-zones and
the semantic hue's pull toward the brand in `generators/color.ts`.

### Prism's rendered checks, as one browser script (`design-check`)

`plugin/scripts/design-check.js` is a plain browser script that Claude runs in its own browser on a rendered
page. It is not run by Node and has no imports. It is built from `@swash/checks`
(`packages/checks/src/browser/designCheck.ts`, by `packages/checks/scripts/browser.mjs` in `npm run build:local`),
so it runs the same detectors as the `verify` tool. What it holds, from `../prism` at `e84c223`:

- `src/browser/collect.ts` (the page collector);
- `src/logic/render/cap.ts` and the cap and ordering in `src/logic/render/detectors/run.ts`;
- from `src/logic/render/detectors/`: `background`, `contrast`, `textContrast`, `nonTextContrast`, `textSize`,
  `lineLength`, `targetSize`, `contentOverflow` and `shared`;
- the parameters of the matching rules in `data/rules/*.yaml`, written in as constants.

**Changes** (now in `@swash/checks`, below): each finding carries a fix; the collector anchors selectors on ids only (Prism's `data-prism-id`
is gone); an element's parent is its nearest collected ancestor, so a wrapper with no box (`display:
contents`) no longer cuts the chain (Prism takes the direct parent; the same defect is there); the collector
keeps each element's text lines and its `aria-level` for the two new detectors, and skips an element clipped to
nothing (screen-reader-only text, a dialog's focus guards), which Prism collects and checks. **Left out of the script:** `tells`
(the `verify` tool runs it). **Swash's own:** `textOverlap` (text running into
other text or across an image's edge) and `headingHasContent` (a heading with nothing under it; a title that closes its own tile, after
its image, is not reported), `pageErrors` (an error recorded on load, and a chart with no marks) and `nearAlignment` (an edge 1 to 4 px off a line three
other nearby elements share), both from two spikes (G.8, G.9), and `cornerFit` (a
container whose corner is not that of what it holds plus the space between; the collector keeps each corner's
radius for it). Its tests render fixture pages in a real
browser through `playwright-core` (`tools/test/features/check-a-design.test.ts`).

### Prism's design folder model, as a module (`@swash/design`)

`packages/design` is the design module of ADR 0015, ported from `../prism` at `e84c223`.
Each file names its source in a header comment.

- **`src/schemas/`** from `src/schemas/`: `slug`, `prismJson`, `decisionNote`, `componentEntry`,
  `interfaceContract`, `userFlow`, `designFolder`, `feedback`, `feedbackInbox`, `artifactPick`, `artifact`,
  `rule`, `coverage` and `offSystemParams`.
- **`src/data/`** from `src/data/`: `projectFiles`, `generatedFiles`, `frontMatter`, `sections`,
  `structuredProse`, `tokens`, `literals`, `rules` and `store`.
- **`src/data/detectors.ts`:** the catalogue part of `src/logic/checks/detectors.ts` (`KNOWN_DETECTORS`) and the
  params schema of `cssFontSizeUnit.ts`, without detector code; the checks module attaches its detectors to
  these ids.
- **`src/validate.ts`:** the part of `src/logic/checks/check.ts` (`checkWithRules`) that picks the design files
  in scope, validates them and resolves the rule layers.
- **`rules/`:** the 28 rule records of `data/rules/`.
- **Tests:** `src/data/store.test.ts` and `src/schemas/rule.test.ts` (moved to `test/`), and the steps of
  `tests/features/` for the scenarios this module owns (`validate-design-folder`, `resolve-rule-layers`,
  `yaml-error`, `themes`; see each feature file's description).

**Changes:** imports lose their `.js` suffix; `PrismError` is `DesignError`; messages say Swash where they named
Prism; knowledge comes from `@swash/knowledge` (which now exposes a medium's canvases), passed in, instead of
Prism's `data/knowledge.ts`. The file formats were brought in with Prism's names and renamed to Swash's on
2026-12-22 (ADR 0024): `design/swash.json`, `$extensions.swash`, `data-swash-*` and the generated-file headers. **Left out:** `data/knowledge.ts` and `data/catalog.ts` (duplicate
`@swash/knowledge` or belong to `context`); `data/source*.ts`, `sourcePositions`, `tokenPositions` and
`artifactMarks` (only the checks read them; they need `postcss`, `parse5` and `typescript`);
`generatorTables`, `random` and `snapshotOklch` (generators); `data/shipped.ts` (replaced by
`src/data/shipped.ts`, which reads `rules/` beside the package, or `DESIGN_RULES_DIR`; the local server's build
embeds the rule files instead).

### Prism's checks, as a module (`@swash/checks`)

`packages/checks` is the checks module of ADR 0015, ported from `../prism` at `e84c223`. Each
file names its source in a header comment. Its tools are `check` and `verify`, both `runs: local`.

- **`src/checks/`** from `src/logic/checks/`: `check`, `budget`, `cssFontSizeUnit`, `cssMotionUnguarded`,
  `detectors` (the detector code, attached to `@swash/design`'s `KNOWN_DETECTORS`), `drift`, `expressionValues`,
  `feedbackComparison`, `offSystem`, `staticDetector` and `staticTells`.
- **`src/render/`** from `src/logic/render/` (`plan`, `cap`, and `detectors/` including `tells`), and
  `render/playwright.ts` from `src/front/playwright.ts`; **Swash's own:** its second lookup, the plugin's own
  `playwright-core` when the project has no Playwright (ADR 0023), and the plan's page script saved to a file
  (`render/plan.ts`).
- **`src/verify/`** and **`src/stress/`** from `src/logic/verify/` and `src/logic/stress/`.
- **`src/data/`** from `src/data/`: `sourceCss`, `sourceHtml`, `sourceJsx`, `sourcePositions`, `tokenPositions` and
  `artifactMarks` (they need `postcss`, `parse5` and `typescript`, at Prism's versions).
- **`src/schemas/`** from `src/schemas/`: `finding`, `verdict`, `checkInput`, `evidence`, `renderPlan` and `snapshot`.
- **`src/browser/`** from `src/browser/`: `collect` and `entry` (the render script `verify` injects).
- **Into `@swash/design`:** `src/logic/project/projectTokens.ts` (`tokenName`, `tokenValue`, `projectTokens`), so
  the checks and the system module share one projection.
- **Tests:** the steps of `tests/features/` for the scenarios this module owns, in `packages/checks/test/features/`
  (each feature file in `specs/features/` names its source), and `tests/support/thresholds.ts`.

**Changes:** imports come from `@swash/design` and `@swash/knowledge`; `PrismError` is `DesignError`; the check
input has no `project` (the local server gives the root); `snapshotOklch` calls culori directly. A generated page
(board, tune, stress, review) is judged by the stamp line its writer puts after the header (`pageStamp`: the
hash of the files it was made from), never by rendering it again; Prism re-rendered pages. **Left out:** Prism's
CLI and its exit codes, the scenarios that run Prism's `examples/` samples, and the writing of stress pages (the
module that writes pages owns it). **Swash's own:** `textOverlap`, `headingHasContent`, `pageErrors`, `nearAlignment` and `cornerFit` (from `design-check`),
`pageStamp`, the placeholder reason in `background`, and the browser build of `design-check`.

### Prism's system tools, as a module (`@swash/system`)

`packages/system` is the system module of ADR 0015, ported from `../prism` at `e84c223`. Each
file names its source in a header comment. Its tools are `context`, `generate`, `apply`, `project` and `sync`,
all `runs: local`.

- **`src/context/`** from `src/logic/catalog/` (`context`, `words`) and `src/data/catalog.ts`, with its input
  from `src/schemas/context.ts`.
- **`src/generate/`** from `src/logic/generators/` (`generate`, `colour`, `colourMath`, `spacing`, `directions`),
  `src/data/generatorTables.ts` (as `tables`), `src/data/random.ts` and the input from `src/schemas/generate.ts`.
- **`src/project/`** from `src/logic/project/project.ts` and the token part of `projectListed.ts`.
- **`src/apply/`** and **`src/sync/`** from `src/logic/apply/` and `src/logic/sync/`, with their inputs from
  `src/schemas/`.
- **`src/snapshotOklch.ts`** from `src/data/snapshotOklch.ts`, exported with `context`, `readCatalog`,
  `seededRandom`, `tokenName` and `tokenValue` for the surfaces module.
- **Tests:** the steps of `tests/features/` for the scenarios this module owns, in `packages/system/test/features/`
  (each feature file in `specs/features/` names its source). The directions scenarios are the rule "Directions
  are a seeded draw from knowledge" of `start-stages.feature`; the themes scenarios the design module handed on
  are `project-themes.feature`.
- **Not Prism's:** `src/sync/cssVariables.ts` is Swash's own around Prism's name and value reading. The two shadcn
  stylesheets `sync` is tested on are shadcn/ui's (MIT), in `packages/system/test/fixtures/shadcn/`, whose README has the
  versions and dates.

**Changes:** imports come from `@swash/design`, `@swash/checks` and `@swash/knowledge`; `PrismError` is
`DesignError`; no input has a `project` (the local server gives the root); an aesthetic's registers, media,
lenses and scheme types come parsed from `@swash/knowledge`'s corpus instead of read from its front matter;
`project` writes and removes only the token projection, and `sync` finds component exports with
`@swash/checks`' `componentExports`; `sync`, and `generate` writing a proposal, write `design/swash.json` as `{}` when
the project has none, so the proposal can be applied. Small inline fixtures replace Prism's `examples/` samples. **Left out:** the
contrast and type-scale generators and `hexMeeting` (the engine's `contrast` and `type-scale` tools do that
work), Prism's CLI and its exit codes, the board and its pages (the surfaces module's, above), and the scenarios of
choosing forms and planning a goal tree.

### Prism's pages, as a module (`@swash/surfaces`)

`packages/surfaces` is the surfaces module of ADR 0015, ported from `../prism` at `e84c223`.
Each file names its source in a header comment. Its tool is `board`, `runs: local`.

- **`src/board/`** from `src/logic/board/`: `board`, `brandBoard`, `kitComponents`, `kitTabs` (as `kitGroups`, without the tabs), `palette`,
  `rebase`, `review` and `surfaces`.
- **`src/tune/`** from `src/logic/tune/`: `tune` and `page`.
- **`src/browser/`** from `src/browser/`: `tune` and `save` (Prism's `kitTabs` is gone: the kit page is one document), built by `scripts/browser.mjs` (from
  `scripts/build-browser.mjs`) into `plugin/dist/swash-tune.js` during `npm run build:local`. `collect` stayed
  with the checks module.
- **`src/write.ts`** from the board part of `src/logic/project/projectListed.ts`, with the stress pages.
- **`assets/`** from `data/board/`: `review-panel.html` and `tune-panel.css`, embedded in the local server's
  build.
- **Tests:** the steps of `tests/features/` and `tests/slow/` for `system-board`, `tune` and `review-page`, in
  `packages/surfaces/test/features/` (the browser rules in the `*-in-a-browser` files), and the swatch scenario
  of `tests/features/themes.test.ts`. Prism's `examples/app-settings` and `examples/web-landing`, without their
  boards and READMEs, are the fixtures in `packages/surfaces/test/fixtures/`.

**Changes:** the `board` tool writes the pages; Prism's `prism project` wrote them with the CSS. Each page
carries the checks module's page stamp after its header (`pageStamp`, over every project file read to make the
pages). Imports come from the modules' indexes: `@swash/system` (`context`, `readCatalog`, `tokenName`,
`tokenValue`, `seededRandom`), `@swash/checks` (`hasEmptyTargets`, `stress`, `contrast`, `over`, `pageStamp`) and
`@swash/design`; the page script imports the browser entries `@swash/checks/browser` (`collect`,
`runDetectors`) and `@swash/design/browser` (`projectTokens`), which hold no Node code. The board reads the
media's canvases from `@swash/knowledge`'s corpus. **New in Swash:** `src/board/guidelines.ts` makes the kit page the
brand guidelines document: nine sections (cover, voice, logo, colour, type, pictures, components, mediums, for approval) in a fixed order, filled from the tokens, the
brief, `design/brand/logo.svg` and the brand notes `design/brand/guidelines.md` (format: `BrandNotes` in
`@swash/design`), each marked as missing when its source is absent. The document is set in the kit's own faces and
colours (`--g-*` properties on `<main class="guide">`), shows each colour once (`colours.ts`), draws the kit's own
component entries, and keeps the standard controls the tune panel works on in a collapsed detail. **Left out:** Prism's scenarios over its shipped sample
boards, and its CLI.

### Prism's staged skills

`plugin/skills/design-<stage>/SKILL.md` is Prism's `skills/` at `e84c223`, renamed to sit with Swash's skills
and merged with them; it is prose, so no code was ported:

- `start`, `layouts`, `directions`, `brand-kit`, `revise`, `document`, `figures` and `adopt` became
  `design-start` and so on, each with a goal line added. `start` keeps "When no person is there to answer",
  which every stage follows.
- `brief` merged into `design-package`: the brief (`design/brand/brief.md`, in the format the design module
  validates) is written for every request, and the package (product, stories, coverage, done) for an app, a
  screen set or a large feature.
- `build` merged into `design-build`, which keeps `build-a-page`'s accepted spec (one page in the developer's
  stack, previewed in the dev server and checked with `design-check`, with no build, typecheck or lint step).
  From `build` it takes the lookups into a `design/` system (`context` by job, "When something is missing", the
  `check` and `verify` steps), the rule citations and the report; from `src/logic/project/projectTokens.ts`
  which variables to write and where (shadcn's names, Tailwind's `@theme` namespaces, custom properties on
  `:root`). Decks and images, which Prism's `build` also made, are out of `design-build`'s scope.

**Changed:**

- Tools are Swash's: Prism's `knowledge` tool is `knowledge-search` and `knowledge-get` (with the sector
  entries, which Prism did not have); its `type-scale` generator is the engine's `type-scale` tool (ADR 0015);
  checking a file in `design/` is `validate-design`, and Prism's `project` tool is split between `project`
  (the stack's variables) and `board` (the kit page and review copies). Prism's command line (`prism verify`,
  `prism context --in-flight`) is gone from the prose.
- Colour has a stated reason (the brand, then the aesthetic's colour character, then the sector's tone); the
  lists of colours and looks to avoid in `brand-kit` and `directions` became that reason. Prism's "AI tells"
  are Swash's named defaults (ADR 0016): each is allowed with a reason from the brand, the aesthetic, the sector
  or the brief, recorded in `design/reasons.md` before the build, and the `check` and `verify` tools read it.
- "As the form catalogue says" is gone from `design-figures`: Swash's library has no forms kind yet.

**Tests:** from Prism's feature files, the scenarios a test proves without a model run (the skills ship, the
start skill links each stage, the tools and rules named exist, no skill types a threshold, the marketplace and
the server's file) are in `specs/features/design-in-stages.feature` and `install-the-plugin.feature`, run by the
plugin check. Prism's test of the tools named became `checkSkillNames` in `tools/plugin-check/lib.mjs`, which
reads the tools from the built local server and the rules from `packages/design/rules/`.

### Canvases with heights, and fixed canvases

**Swash's own;** Prism's render plan kept a medium's widths and rendered every width at 900 high. The plan now
carries each canvas's width and height (`RenderPlan.pages[].canvases`, from the medium entries; a canvas with no
height renders at 900), `renderPages` sets both, and verify counts a canvas covered by evidence at its width and,
when the evidence says one, its height (`Evidence.height`). A canvas the medium marks `fixed: true` (a slide, a
social image) is held at its exact size, and the new rule `fits-the-canvas` with its detector
`rendered-fits-canvas` (`packages/checks/src/render/detectors/fitsTheCanvas.ts`) reports a slide-sized element whose
text runs past it, or, where no element is that size, a page that scrolls. **Limit:** a slide whose box has grown past the canvas height (it is no longer exactly that size) is not found. Both the render plan and the quick check
(`plugin/scripts/design-check.js`, built by `packages/checks/scripts/browser.mjs`) read the fixed sizes from the
medium entries. The `design-build` skill checks at the medium's canvases and between them, and has Prism's
`build` handling of `token-variable-known` and `component-code-present` back (`skills/build/SKILL.md` at `e84c223`).

### The deck stage (`build-a-deck`)

**Prism's** `skills/build/SKILL.md` (at `e84c223`) gave the shape of a build stage that checks every page at its real
size and looks at it as well; the `design-deck` skill (`plugin/skills/design-deck/`) is Swash's own on that shape,
adding the arc by deck type, the talk or read-alone reading, the print styles and the export. **Swash's own:** the
rule `talk-text-minimum` (`packages/design/rules/`, detector `rendered-talk-text-minimum` in
`packages/checks/src/render/detectors/talkTextMinimum.ts`), which holds text of a deck marked
`data-reading="talk"` to the floor in the ux entry `slide-presentation-design`; the quick check collects the mark;
and `plugin/scripts/export-deck.mjs`, which prints a deck to PDF through an installed Edge or Chrome over the
DevTools protocol (Node built-ins only) and compares the page count with the slides. The `deck` medium entry and
the ux entry gained arcs by deck type and the talk-or-read-alone choice, written as our own synthesis.
**Limits:** the floor does not judge text inside an SVG (reported as unverified); the canvas check does not see
text that leaves a slide's own frame margins; the export needs a Chromium-based browser on the machine, and the
fonts in the PDF are the machine's.

### Social images (`build-a-social-image`)

**Swash's own;** Prism had the medium entry (`social-image`, carried here earlier) but no stage that built and checked
an image. **New:** the stage skill `design-social-image` (`plugin/skills/design-social-image/`); the rule
`thumbnail-text-minimum` (`packages/design/rules/`, detector `rendered-thumbnail-text-minimum` in
`packages/checks/src/render/detectors/thumbnailTextMinimum.ts`), which holds a headline marked `data-headline`, on a
page marked `data-reading="glance"`, to a floor once the canvas is drawn at a thumbnail's width (both numbers are in
the rule record); a `--shot` mode of `plugin/scripts/export-image.mjs`; and the `social-image` medium entry deepened
(forms, a carousel plan, thumbnail and safe-area guidance, how an aesthetic and a sector come in), written as our own
synthesis. **Read 2026-12-13:** Sprout Social's image-size guide for the story safe areas (about 14% top and bottom),
the 3:4 profile grid crop and carousels sharing one aspect ratio, facts only, registered in
`packages/knowledge/sources/media/social-image.yaml`. **Limits:** only the headline is held to the floor, not other
text; the floor judges the computed size, so a headline in an SVG is reported as unverified; the check does not know
what a platform covers (the safe areas are looked at by eye); the export needs a Chromium-based browser, and fonts are
the machine's.

### Explainer images

**Swash's own;** neither Swash nor Prism had the medium. **Read, not copied:** Prism's `skills/figures/SKILL.md` at
`e84c223`, whose planning and diagram guidance is already in `design-figures`; the new `design-explainer` links to
it rather than repeating it. **New:** the `explainer-image` medium entry (with its sources register, ADR 0012, two
sources read 2026-12-13) and its three fixed canvases; the stage skill `design-explainer` and the tagging contract
`design-explainer/figures.md`; four rules with their rendered detectors in
`packages/checks/src/render/detectors/figures.ts` (`figure-key-matches-marks`, `figure-labels-clear`,
`figure-connectors-clear`, `figure-values-match-data`), which read an SVG figure tagged with data attributes and a
`<metadata>` data block (the collector keeps those attributes, an SVG element's fill and stroke with its width and
dashes, and the points along a connector's path); and `plugin/scripts/export-image.mjs`, which writes each inline SVG
of a page as an SVG file and a PNG drawn by an installed Chrome or Edge. **Limits:** only a figure tagged as the contract
says is checked; text across an untagged line or path is not found; a number derived from the data (a total) is not
checked against it; a label over a connector, a minimum text size and a bar of value 0 drawn at zero width are not
checked; two key entries that differ only in shape are reported as alike; the PNG needs Chrome or Edge on the machine.

### The design-thinking core

**Swash's own;** neither Swash nor Prism had it. `plugin/skills/design-start/thinking.md` is the short core every
making skill links before its own steps; `tools/plugin-check/lib.mjs` holds those skills to the link and refuses a
skill that repeats a sentence of the core. The questions are widely held ideas written in our own words, with no
list copied: jobs to be done (Christensen, Hall, Dillon and Duncan, _Competing Against Luck_, 2016); cognitive
load (Sweller, "Cognitive load during problem solving", 1988); progressive disclosure, and recognition over
recall (Nielsen, 1994, and the Nielsen Norman Group's articles on each); stages of awareness (Schwartz,
_Breakthrough Advertising_, 1966) and the doubts that stall a decision (Moesta, _Demand-Side Sales 101_, 2020);
WCAG 2.2's success criterion 2.5.7, Dragging Movements; and, for the business goal beside the user's and the
list of deceptive patterns it rules out (2026-12-19), deceptive patterns as
named by Brignull (deceptive.design, 2010 onward), the US FTC staff report on dark patterns (_Bringing Dark
Patterns to Light_, 2022) and the EU Digital Services Act, article 25, written in our own words from what is
widely known of them, not from a fetched copy. How it is written (goals, reasons and examples
rather than emphatic rules) follows current guidance on prompting Claude. **Originality:** checked 2026-12-17 with
`checkFolders` from `tools/originality-check/lib.mjs` against the sources that are online (the Nielsen Norman
Group's progressive disclosure, recognition and recall, and ten heuristics articles; the W3C's Understanding
page for 2.5.7; Wikipedia's cognitive load and outcome-driven innovation pages): passed. The books and the
paper were not compared, since no copy is cached; the core names their ideas and copies no wording from them. The deceptive-pattern lines were not run through
the originality check, since none of those three sources is cached.

### Each medium says what success is

**Swash's own;** Prism's media entries said how people meet a design, not what a good one does. Each of the seven media entries now has a "Unit and success" section (`packages/knowledge/corpus/media/`): the unit as a beat or a moment, success and failure a reviewer can observe, and an example of each. The `document` medium (reports, one-pagers, read-alone PDFs) is new, as is the `pictures` entry (`packages/knowledge/corpus/ux/pictures.md`), the one home for choosing, drawing, finding and handing over pictures; it is a UX entry, not a medium, because a medium needs canvases and can be picked as one. The picture steps of `design-social-image`, `design-deck` and `design-explainer` point to it. **Read 2026-12-19:** the Nielsen Norman Group's inverted pyramid and how-users-read articles (conclusion first, descriptive headings), its icon usability article, and Wikipedia's pictogram page, facts only, registered in `packages/knowledge/sources/media/document.yaml` and `sources/ux/pictures.yaml`. The drawing-while-looking method comes from Swash's own SVG canvas spike (2026-12-18), kept outside the repo. **Limits:** the sections are checked for their parts, not for being good; that is the owner's read of samples.

### Prism's knowledge listing and filters

`knowledge-search` and `knowledge-get` (`packages/knowledge/src/index.ts`) take the behaviour of Prism's
`knowledge` tool (`src/logic/knowledge/knowledge.ts` and `src/schemas/knowledge.ts` at `e84c223`, specified by
`docs/living/features/query-knowledge.feature`); no code was copied, since Swash's search ranks by BM25 and
returns passages. **Taken:** with no query, a list of a kind's entries in id order; `register` and `medium`
filters that keep only the aesthetics naming them, refused for another kind ("register and medium only filter
aesthetics.") and for an id the corpus lacks ("No register ..."); a limit from 1 to 50; one section of an entry
by its title, in any case ("No section ... in ..." naming the sections there are). **Changed:** a search
without a limit still returns 5, and a list returns up to 50 with its total; a section is read with
`knowledge-get`'s `section`, and refused beside a passage id. **Left out:** Prism's ranking by the share of query
words an entry holds, and the file-contract checks of its knowledge folder (`loadCorpus` and `library:check`
cover Swash's). The scenario is `lists-aesthetics-for-a-medium-and-register` in
`specs/features/search-the-design-knowledge.feature`; the other cases are a table in
`packages/knowledge/test/search.test.ts`.

### Knowledge corpus
Re-copy `../prism/data/knowledge/` into `packages/knowledge/corpus/`, then run the recall@5 eval. It must not
fall below the baseline.

The copied entries record no sources: Prism dropped them on purpose. ADR 0012 requires every entry to be our
own synthesis of at least two sources, with each source in a sources register, and to pass the originality
check before the repo or the plugin is published. The 239 entries already copied
are audited, and rewritten where they fail, by the audit of the existing corpus. A re-copy brings in unchecked text
again, so it goes through the same register and check.

Every tool that runs anywhere must stay pure: no I/O, no clock and no randomness inside `run`. A local tool
may read and write the project folder it is given, and only the local server serves it (ADR 0015).

### Design guards

Swash's own; nothing ported. `plugin/skills/design-guards/SKILL.md` is prose, and `--fail-on-findings` in `apps/local/src/cli.ts` is a small addition to the command line (see the Prism command line above): exit code 3 on findings.

### Pictures drawn while looking

**Swash's own.** `plugin/scripts/look.mjs` draws an SVG at several sizes on one PNG with the browser `export-image.mjs` already finds (no new dependency), and the `pictures` entry (`packages/knowledge/corpus/ux/pictures.md`) gains the drawing-while-looking method, building rich pictures by a generator, weight, light and dark, motion, characters, what to offer instead of a likeness, and why information pictures work or fail (small working memory, the eye going to difference first, grouping, labels beside marks, one path, layered detail, familiar forms, trust), written as reasons in our own words. Drawn from Swash's SVG canvas spike (2026-12-18) and capability survey (2026-12-19), kept outside the repo. **Limits:** whether a picture reads is the owner's read of samples.

## The publication medium and skill

**Swash's own;** a `publication` medium entry (`packages/knowledge/corpus/media/publication.md`) and the `design-publication` skill for specifications, guides, manuals, mini textbooks and lessons read through, looked up in and printed. The approach (a small book trim, a serif set for long reading, gray ink, callouts that each do one job, a crash course up front, a self-check and a "go deeper" list closing each chapter, cited sources, an index, imposition for print) comes from the owner's description in the card, written fresh; nothing was taken from any earlier book's text or names. **Read 2026-12-19:** Wikipedia's Book design, Imposition and Index (publishing) pages, facts only (the parts of a book, what imposition is, an index by subject against a contents list), registered in `packages/knowledge/sources/media/publication.yaml`. The export script (`plugin/scripts/export-publication.mjs`) and its browser printing (`plugin/scripts/lib/browser-pdf.mjs`) are Swash's own, written on the shape of `export-deck.mjs`. **Limits:** the entry's parts are checked, not whether it is good (the owner's read of three samples); the TeX route is tested only where a TeX engine is installed.

### Pictures for an email

**Swash's own,** with facts from three pages read 2026-12-19 (registered in `packages/knowledge/sources/media/email-image.yaml`, facts only): Litmus on dark mode in email (partial or full invert in some clients, a translucent outline or a flattened ground for transparent PNGs), and the Can I email pages on SVG and `@font-face` support (SVG patchy, web fonts a minority). The `email-image` medium entry (`packages/knowledge/corpus/media/email-image.md`) and the "Email pictures" section of `design-social-image` are written from those and from what clients are known to do (hold images back until asked, show a roughly 600 pixel column on a phone). **Limits:** client behavior changes, so the entry states goals and reasons, not a client table; the 100 KB budget per picture (about 300 KB for an email's pictures together) was proposed on the card (the 300 KB total is the builder's, awaiting the owner), not a measured limit; the plugin cannot write an animated GIF, so motion stays a question; whether a picture holds on light, dark and with images off is the owner's read of samples.

### Designs seen in passing

**Swash's own,** framed by the owner: a design's information is set by the time, distance and space it is met in. The `poster` medium entry (`packages/knowledge/corpus/media/poster.md`), a sentence in the design-thinking core, and the "Posters, flyers, billboards and web ads" section of `design-social-image`, which uses the image and publication export scripts unchanged. **Read 2026-12-24** (facts only, registered in `packages/knowledge/sources/media/poster.yaml`): the MRC viewable impression guideline (half the pixels for one second), the FHWA study of drivers' glances at digital billboards (mostly under a second; road signs figured at 30 ft per inch of letter), Lamar's billboard tips hosted by Oregon DOT (a seller's few seconds and very few words) and DENSO WAVE's QR margin. **Rules of thumb with no primary source:** an inch of letter per 10 ft, a QR code a tenth of its scanning distance, and 1/8 in past the cut edge. **Limits:** no lab study of poster viewing time was read, so those rows are judgment; nothing here covers press color separation, large-format printer templates, animated ads or local sign rules; whether a piece works is the trial's and the owner's read.

### A video planned before it is animated

**Swash's own,** framed by the owner: a film is planned as story, beats and resting frames, then animated. The `video` medium entry (`packages/knowledge/corpus/media/video.md`), the `design-video` skill, the plan's format (`packages/design/src/schemas/videoPlan.ts`) and the player on the review page. **Read 2026-12-25** (registered in `packages/knowledge/sources/media/video.yaml`): Tversky, Morrison and Betrancourt, "Animation: can it facilitate?" (motion often teaches no better than good stills, and fails when too fast or busy to follow), Google Ads' ABCD guidance for video, and WCAG's three-flashes criterion. **Limits:** no source on reading speed for words on screen was read, so rest times are judgment; nothing here animates or writes a video file; whether a plan is good is the trial's and the owner's read.

### Designs that move (`designs-that-move`)

**Swash's own.** The film player (`packages/design/src/film/filmScript.ts`, one script for the review page, `verify` and the export), `plugin/scripts/export-video.mjs`, the rules `film-does-not-flash`, `film-words-readable` and `film-length-agrees`, and the making half of the `video` entry and the `design-video` skill. ffmpeg is used when it is installed and never shipped. **Read 2026-12-25** (registered in `packages/design/sources.yaml`): WCAG's three-flashes criterion, whose thresholds the flash rule applies, and the BPS Research Digest on Brysbaert's review of reading rates (238 words a minute on average), which the words rule is set from. **Limits:** the review itself was not read, and its rates are for reading text at one's own pace, not words in a film, so the rule is a floor and "twice at a calm pace" stays judgment; saturated red flashes that keep the same brightness are not measured, nor is the contrast of words while something moves.

### Logos (`design-a-logo`)

**Swash's own.** The `logo` medium entry (`packages/knowledge/corpus/media/logo.md`), the `design-logo` skill, the `logo-letters-are-shapes` rule and `plugin/scripts/outline.mjs`, which has the installed Chrome or Edge write a font's glyphs as outlines into a PDF (text under a 3D transform) and reads them back, so no font library was added. **Read 2026-12-25** (facts only, registered in `packages/knowledge/sources/media/logo.yaml`): the abstracts of Henderson and Cote (1998, which logos are recognized) and Luffarelli, Mukesh and Mahmood (2019, logos that say what a business does), the USPTO's page on clearance searches and the SIL Open Font License FAQ. Microsoft's font redistribution FAQ, read the same day, is what the skill says about Windows fonts. **Limits:** only the two studies' abstracts were read; no trademark search is made; outlining was tried on Windows with Edge only; whether a mark is any good is the trial's and the owner's read.

### Site icons and link previews (`site-icons-and-link-previews`)

**Swash's own.** The `site-identity` medium entry (`packages/knowledge/corpus/media/site-identity.md`), `site-identity.md` and `in-place.html` in the `design-social-image` skill, the icon export (`plugin/scripts/lib/icon-files.mjs`, which writes the `.ico` container itself) and the `pages-share-well` rule. The ten tabs beside the icon in `in-place.html` are made-up marks. **Read 2026-12-25** (facts only, registered in `packages/knowledge/sources/media/site-identity.yaml`): the Open Graph protocol, Meta's pages on link pictures and WhatsApp previews, Apple's TN3156, web clip and app icon pages, LinkedIn's help, Google's favicon page, web.dev on maskable icons and MDN on installable apps; Next.js's pages on icons and metadata inform the build skill. **Limits:** X's own card page could not be opened (it asks for payment), so `twitter:card` rests on Apple's page; most pages were read through a tool that answers questions about a page; nothing was fetched by a real platform, so how each one shows a preview is unproven. **A rule of thumb with no primary source:** 16, 32 and 48 px inside `favicon.ico`.

### Printed brand pieces (`printed-brand-pieces`)

**Swash's own.** The `printed-piece` medium entry (`packages/knowledge/corpus/media/printed-piece.md`), `printed-piece.md` and `as-object.html` in the `design-social-image` skill, the `words-hold-on-paper` and `folds-stay-whole` rules and `--fragment` in `export-publication.mjs`. **Read 2026-12-25** (facts only, registered in `packages/knowledge/sources/media/printed-piece.yaml`): VistaPrint's card sizes, Packlane's type, line and template pages, GS1 UK's barcode guide and 21 CFR 101.2 on food label type. **Rules of thumb with no primary source:** words 1/16 in from a fold, a cut within 0.02 in of a fold for 1/4 in or more counted as running along it, 85 × 55 mm for a European card, 3 mm past a cut where a printer works in metric, a third of a jar's label seen at once, and which finishes cost more. **Limits:** the numbers are one or two printers' own, and each printer's replace them; nothing was printed, cut or folded; separating inks, designing a box's structure and the legal review of a label are not covered.
