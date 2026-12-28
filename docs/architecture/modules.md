# Development view: modules and allowed dependencies

Status: draft 3, 2026-12-12, revised for iteration I04 (`@swash/design`, `@swash/checks`, `@swash/system` and
`@swash/surfaces` added, with their browser entries and the three built files in `plugin/`). Draft 2
2026-12-09, revised 2026-12-10 for ADRs 0009 to 0012 and 2026-12-12 for ADR 0015.

The code-level picture of the [context map](../../specs/domain/context-map.md): UML package diagrams drawn as
flowcharts (Mermaid has no package diagram). An arrow means "may import"; a dotted arrow is a link that is not
an import. Any import not drawn here is forbidden. Planned work turns this view into
dependency-cruiser rules in `npm run check`, so it can't drift from the code without the check failing.

## Which package may import which

The modules depend one way ([ADR 0015](../adr/0015-local-first-modular-monolith.md)): the registry, then design,
then checks, then system, then surfaces, with knowledge and the engine beside them. Each front door composes the
modules' `tools` lists.

```mermaid
flowchart TB
    subgraph apps["apps/ (adapters: front doors and entry points)"]
        api["apps/api<br/>REST + MCP over HTTP,<br/>anywhere tools only"]
        local["apps/local<br/>stdio MCP + command line,<br/>every tool (tools.ts composes)"]
        authzapp["apps/authz (planned)"]
    end

    subgraph pkgs["packages/ (bounded contexts)"]
        registry["@swash/registry<br/>ToolDefinition, runs"]
        engine["@swash/engine<br/>generators, verifiers"]
        vendor["engine/vendor/themeworks<br/>(vendored, read-only)"]
        knowledge["@swash/knowledge<br/>corpus, BM25, sources/"]
        design["@swash/design<br/>design folder, rules,<br/>token model (+ /browser)"]
        checks["@swash/checks<br/>static and rendered checks<br/>(+ /browser)"]
        system["@swash/system<br/>context, generate, apply,<br/>project, sync"]
        surfaces["@swash/surfaces<br/>board, kit, tune,<br/>review pages"]
        access["@swash/access (planned)<br/>Principal, token checks"]
    end

    api --> engine
    api --> knowledge
    api --> registry
    api --> access
    authzapp --> access
    local --> engine
    local --> knowledge
    local --> design
    local --> checks
    local --> system
    local --> surfaces
    local --> registry
    engine --> registry
    engine -->|"only src/tools (D2)"| vendor
    knowledge --> registry
    design --> knowledge
    design --> registry
    checks --> design
    checks --> knowledge
    checks --> registry
    system --> checks
    system --> design
    system --> knowledge
    system --> registry
    surfaces --> system
    surfaces --> checks
    surfaces --> design
    surfaces --> knowledge
    surfaces --> registry
```

**What to notice:**

- **No module imports the engine.** Only the front doors compose it. `@swash/system` and `@swash/surfaces`
  measure contrast with `culori` and with `@swash/checks`' own `contrast` (from Prism), not with the engine's
  `contrast` tool (see "Open" below).
- **`@swash/design` reads the knowledge corpus** for the media's canvases; `@swash/checks` reads it for the
  same, through the package index.
- **The browser entries** `@swash/design/browser` (the token projection and file patterns) and
  `@swash/checks/browser` (the collector and the rendered detectors) are the only things a page script may
  import from a module. `@swash/surfaces`' tune panel imports both, so it saves the same CSS the `project` tool
  writes and measures contrast with the same detectors the render plan runs.
- **The film player** lives in `@swash/design` and is put in the page by the review page, `verify` and the export (`plugin/dist/film.js`).

**npm packages each may import at run time** (the `dependencies` of its `package.json`; the build tools
`esbuild` and `typescript` for type checks are dev dependencies):

| Package | npm packages |
| --- | --- |
| `apps/api` | `hono`, `@hono/node-server`, `@modelcontextprotocol/server`, `zod` |
| `apps/local` | `@modelcontextprotocol/server`, `zod` |
| `@swash/registry` | `zod` (types only) |
| `@swash/engine` | `culori`, `fuse.js`, `zod` |
| `@swash/knowledge` | `yaml`, `zod` |
| `@swash/design` | `culori`, `parse5` (to read a video's stills), `yaml`, `zod` |
| `@swash/checks` | `culori`, `parse5`, `postcss`, `typescript` (to read JSX), `zod` |
| `@swash/system` | `culori`, `postcss`, `typescript`, `yaml`, `zod` |
| `@swash/surfaces` | `culori`, `parse5`, `zod` |

`verify` (`@swash/checks`) loads `playwright` or `playwright-core` from the user's project at run time first,
through `createRequire` on the project's `package.json`, and else imports the plugin's own `playwright-core`,
declared in `plugin/package.json` (ADR 0023).

## What the plugin ships, and how it is built

Five files in `plugin/` are compiled from Swash's own code, committed, and checked for staleness by
`npm run local:check`; the outside packages they import install from npm with the plugin (ADR 0021). The build scripts reach into packages directly, at build time only.

```mermaid
flowchart TB
    subgraph build["Build scripts (run by npm run build:local, never shipped)"]
        localbuild["apps/local/scripts/build.mjs"]
        checksbuild["packages/checks/scripts/browser.mjs"]
        surfacesbuild["packages/surfaces/scripts/browser.mjs"]
    end

    subgraph pluginisland["plugin/ (Plugin context, runs on the user's machine)"]
        plugin["skills, hooks, scripts<br/>Node built-ins only"]
        dcheck["scripts/design-check.js<br/>(built: the quick check,<br/>pasted into Claude's browser)"]
        dist["dist/swash-local.js<br/>(built: apps/local and Swash's<br/>packages, corpus, rules, assets)"]
        tune["dist/swash-tune.js<br/>(built: the tune panel's<br/>page script)"]
        pptx["dist/deck-pptx.js<br/>(built: the PowerPoint<br/>writer, ADR 0018)"]
        pagelibs["dist/page-libraries.js<br/>(built: puts culori<br/>before a page script)"]
        npm[("node_modules/<br/>(installed from npm<br/>with the plugin)")]
    end

    api["apps/api (hosted)"]
    tools["tools/ (repo tooling: checks,<br/>board, tests for plugin scripts)"]

    localbuild -->|"build-time import"| checksbuild
    localbuild -->|"build-time import"| surfacesbuild
    localbuild -. "esbuild writes" .-> dist
    localbuild -. "esbuild writes" .-> pagelibs
    checksbuild -. "esbuild writes" .-> dcheck
    surfacesbuild -. "esbuild writes" .-> tune
    dist -. "reads from beside itself,<br/>writes into tune pages" .-> tune
    plugin -. "runs with node over stdio,<br/>not an import" .-> dist
    plugin -->|"scripts/design-check.mjs<br/>imports"| pagelibs
    dist -->|"imports at run time"| npm
    pptx -->|"imports at run time"| npm
    pagelibs -. "reads culori's<br/>browser build" .-> npm
    plugin -. "R2, planned: MCP over<br/>the network, not an import" .-> api
    tools -. "tests run its scripts" .-> plugin
```

**What to notice:**

- **`build.mjs` imports the other build scripts, not the package indexes,** and reads the knowledge corpus
  through `packages/knowledge/src/corpus.ts`. These links run at build time and are outside D11.
- **`swash-local.js` embeds** the knowledge corpus, the shipped rule records (`packages/design/rules/`), the
  render script injected into pages a render plan names, and the board's assets (the review panel and the
  tune panel's style). It reads `swash-tune.js` from its own folder when it writes a tune page.
- **Run unbundled** (in tests), `@swash/surfaces` builds the tune script itself, through an import
  path esbuild can't follow, so the server bundle never takes in esbuild.

## Rules (each becomes one dependency-cruiser rule)

| # | Rule | Why |
| --- | --- | --- |
| D1 | `packages/**` never imports `apps/**` | contexts don't know their adapters (hexagonal: ports in, adapters out) |
| D2 | only `packages/engine/src/tools/**` imports `packages/engine/vendor/**` | the anti-corruption layer keeps vendored types out of our contracts |
| D3 | packages import each other only along the arrows above: registry, then design, then checks, then system, then surfaces, with knowledge and the engine beside them | the context map's relationships, and nothing else; one direction, so no module can reach back into one that depends on it |
| D4 | only `packages/access` imports the Firestore client | besides rate-limit counters, accounts and access are the server's only stored data (ADR 0009); where rate-limit counters and DPoP replay records live is open |
| D5 | only `packages/access` constructs a `Principal` | the tenant comes from a verified token, nowhere else |
| D6 | no circular imports anywhere | cycles hide coupling and break tree-shaking |
| D7 | test code may import anything; production code never imports test code | fixtures and builders stay out of the image |
| D8 | `apps/api` front-door files (`app.ts`, `mcp.ts`) hold no business rules: they import contexts, never `vendor/` | REST and MCP stay identical; the parity test depends on it |
| D9 | `plugin/**` imports only `node:` built-ins and files inside `plugin/`, except the compiled `dist/` files (the server, the PowerPoint writer, the page-libraries helper and the tune script), which import outside packages declared in `plugin/package.json` (ADR 0021); the page scripts import nothing and read culori from the page | it runs on the user's machine, with only the packages Claude Code installs from the plugin's lockfile; it reaches no server but its own `swash-local` (ADR 0011, 0015, 0021) |
| D10 | nothing in `packages/**` or `apps/**` imports `plugin/**`; tests in `tools/test/` and `apps/local/test/` may run its scripts and its build (D7) | the plugin is its own context; its contract is files and MCP, not code |
| D11 | a module is reached only through its package index, or its `browser` entry from a page script; it adds its tools to the front doors by exporting `tools` from its index, and `apps/local/src/tools.ts` composes them. Build scripts (`apps/local/scripts/`, `packages/*/scripts/`) may import another package's build script or source file, at build time only | modules stay replaceable, and a new module adds one line to one list (ADR 0015); a browser entry reaches no Node built-in, so a page script can bundle it |

Today D1, D2, D3 and D11 hold by convention and review; D4 and D5 apply once `packages/access` exists. D9 holds
in part through `npm run plugin:check`, which refuses any import that is not `node:` or relative in every plugin
script except the four compiled files in `dist/`, and checks their imports against `plugin/package.json`; a relative import that leaves `plugin/` is not caught yet
(planned dependency rules). Kits and export are not planned packages: ADR 0009 superseded them, so kits live in the
user's repo and Claude exports tokens locally. Planned packages are created when their first card needs them,
not before.

## Open

- **One tool per job** (ADR 0015) holds for the tools the registry serves: only the engine registers `ramp`,
  `type-scale` and `contrast`. Inside the modules, Prism's contrast measurement came in with `@swash/checks`
  (`render/detectors/contrast.ts`), and `@swash/surfaces` and `@swash/system` use it or `culori`'s
  `wcagContrast` directly. Whether they should call the engine instead is the owner's call.
