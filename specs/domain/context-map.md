# Context map

Status: draft 3, 2026-12-12, revised for ADR 0015 and iteration I04 (the design folder, checks, system and
surfaces contexts; two front doors; a tool's `runs`). Draft 2 2026-12-10 for ADRs 0009 to 0012.

Swash is split into bounded contexts, each a module in `packages/` behind one tool registry
([ADR 0015](../../docs/adr/0015-local-first-modular-monolith.md)). Each one owns its words, its data and its
reasons to change. A context talks to another only through the published contract named here: its package
index, and for a page script its `browser` entry. `npm run check` enforces the code boundaries that already
exist (packages never import `apps/`; plugin scripts import only `node:` built-ins and relative files, except
the two built files in `plugin/dist/`); the rest are rules for new code, drawn as package arrows in
[modules.md](../../docs/architecture/modules.md). The hosted server holds no user design content, and nothing
makes model calls ([ADR 0009](../../docs/adr/0009-swash-and-prism-are-one-product.md)).

```mermaid
flowchart TB
    plugin["<b>Plugin</b><br/>skills, hooks, scripts in the user's Claude<br/>plugin/"]
    repo["User's repo<br/>design/"]
    doors["<b>Front doors</b> (adapter)<br/>local server: apps/local, every tool<br/>hosted: apps/api, anywhere tools"]
    tools["<b>Design tools</b><br/>generators and colour checks<br/>packages/engine"]
    know["<b>Design knowledge</b><br/>corpus, search, sources register<br/>packages/knowledge"]
    folder["<b>Design folder</b><br/>design/ model, rules, token model<br/>packages/design"]
    checks["<b>Checks</b><br/>static and rendered checks<br/>packages/checks"]
    system["<b>System</b><br/>context, generate, apply, project, sync<br/>packages/system"]
    surfaces["<b>Surfaces</b><br/>board, kit, tune, review pages<br/>packages/surfaces"]
    access["<b>Access</b><br/>sign-in, approval, tokens<br/>planned: auth server"]
    ops["<b>Operations</b><br/>traces, SLOs, spend<br/>apps/api/src/trace.ts, infra/"]
    tw["ThemeWorks engine<br/>(vendored)"]

    plugin -->|"MCP only: stdio to the local server,<br/>HTTPS to the hosted one"| doors
    plugin -->|"writes and reads, locally"| repo
    doors -->|"tool registry (published language)"| tools
    doors -->|"tool registry"| know
    doors -->|"tool registry, local server only"| folder
    doors -->|"verified principal, hosted only"| access
    folder -->|"project files, inside the root"| repo
    folder -->|"media canvases"| know
    checks -->|"customer-supplier"| folder
    system -->|"customer-supplier"| checks
    system -->|"customer-supplier"| folder
    surfaces -->|"customer-supplier"| system
    tools -->|"anti-corruption layer: src/tools wrappers"| tw
    ops -.->|"observes"| doors
```

**What to notice:**

- **One direction:** design folder, then checks, then system, then surfaces. Each downstream context is the
  customer of the ones above it; none reaches back. Surfaces also uses checks and the design folder directly,
  and checks, system and surfaces read Design knowledge, as [modules.md](../../docs/architecture/modules.md)
  draws. The front doors serve the tools of every context; the arrow to the design folder stands for checks,
  system and surfaces too.
- **No context uses Design tools' code.** The front doors serve its tools; Access delegates identity to Google
  (conformist), which the C4 model draws.

| Context          | Owns                                                                                                                                                                                                                                                | Published contract                                                                                                                                | Status                                                                                            |
| ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| Design tools     | colour, scale and token generation; contrast and colour-vision checks (gates)                                                                                                                                                                       | `ToolDefinition` entries that run `anywhere`: an id, a zod input schema, a pure `run`                                                             | Built (R0)                                                                                        |
| Design knowledge | the corpus and its index; the sources register (`packages/knowledge/sources/`, ADR 0012), which the curator maintains; only each source's id, title and URL reach agents, and its licence, date read, what it informed and any source text never do | `knowledge-search`, `knowledge-get` tool definitions; the shipped corpus through the package index                                                | Built (R0); register built (PL1)                                                                  |
| Design folder    | the `design/` folder model and its validation, file access contained to the project, the rule records and layers, the detector catalogue, the token model and its projection                                                                        | the package index; its `browser` entry (the token projection and file patterns); the `validate-design` tool (`local`)                             | Built (I04, from Prism)                                                                           |
| Checks           | static and rendered checks, render plans, evidence and verdicts, stress previews, page stamps                                                                                                                                                       | the `check` and `verify` tools (`local`); the package index (contrast, drift, stress); its `browser` entry (the collector and rendered detectors) | Built (I04, from Prism)                                                                           |
| System           | building and changing a project's system: context, directions, colour and spacing proposals, applying them, project tokens (CSS, Tailwind, shadcn), sync                                                                                            | the `context`, `generate`, `apply`, `project` and `sync` tools (`local`); the package index                                                       | Built (I04, from Prism)                                                                           |
| Surfaces         | the pages a person opens from disk: the board, brand kit, tune and review pages, stress pages, and their page scripts                                                                                                                               | the `board` tool (`local`)                                                                                                                        | Built (I04, from Prism)                                                                           |
| Access           | users and the allowlist, access requests, approvals, revocation, OAuth clients and tokens, DPoP replay records                                                                                                                                      | a verified `Principal` (user id, tenant id, scopes) handed to the hosted front doors                                                              | Stub (fail-closed)                                                                                |
| Kits             | ~~saved kits and their versions, per tenant~~: kits live in the user's repo                                                                                                                                                                         | ~~`store.forTenant(id)`~~                                                                                                                         | Superseded ([ADR 0009](../../docs/adr/0009-swash-and-prism-are-one-product.md))                   |
| Export           | ~~export jobs and bundles~~: the local `project` tool writes tokens as CSS, Tailwind and shadcn                                                                                                                                                     | ~~enqueue with an idempotency key~~                                                                                                               | Superseded ([ADR 0009](../../docs/adr/0009-swash-and-prism-are-one-product.md))                   |
| Plugin           | skills, hooks and scripts in the user's client, the built local server and page scripts; the `design/` folder in the user's repo                                                                                                                    | the design-package format and criterion ids; the two servers in `plugin/.mcp.json`                                                                | Built, not published ([ADR 0011](../../docs/adr/0011-the-plugin-lives-in-this-repo.md), ADR 0015) |
| Operations       | traces, logs, metrics, budgets                                                                                                                                                                                                                      | the log-field allowlist; W3C `traceparent`                                                                                                        | Built (R0)                                                                                        |
| Front doors      | transport only: the local server (MCP over stdio, a command line) and the hosted server (HTTP, MCP, the web app)                                                                                                                                    | none; they translate and hold no business rules                                                                                                   | Built (R0 hosted, I04 local)                                                                      |

## Rules for new code

- **Front doors hold no business rules.** A rule that REST and MCP both need belongs in a context, so the
  parity test keeps them identical.
- **The vendored engine is behind an anti-corruption layer.** Only `packages/engine/src/tools/` imports from
  `vendor/`. Its types never appear in a tool's input or output schema without being re-declared in zod.
- **Tenant identity comes only from the verified principal** that Access creates. Never from a tool argument,
  because the model writes those.
- **The plugin reaches the tools only through the MCP front doors,** using the published tool definitions: the
  local server over stdio, the hosted server over HTTPS. Its source never imports a package, and nothing in
  `packages/` or `apps/` imports it. Its scripts use Node built-ins only; its built files bundle this repo's
  packages (ADR 0011, 0015). No network except the connector Claude drives and, while a session has the review page
  open, this computer's own address (ADR 0025); no model calls.
- **A `local` tool never runs on the hosted server.** It reads or writes the project the local server was
  started in, and gets that folder from the server, never from an argument; the hosted front doors leave it out
  of every list and call.
- **User design content stays in the user's repo.** The design folder (brief, design package, tokens,
  decisions, work, feedback and the generated pages) is the plugin's, in `design/`. A query to the hosted
  server describes the job, never the user's files.
- **Agents get entries, not provenance.** The sources register is read by the curator and the originality check;
  no tool returns it.
- **A context's data is reached only through its contract.** No context reads another's stored data. The
  server stores only accounts and access data (Access) and rate-limit counters. Which context owns the counters
  is open (no card yet); where DPoP replay records are kept is open.
- **A new context, or a change to a contract here, needs a decision record** and the owner's yes.
