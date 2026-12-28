# Deployment view

Status: draft 4, 2026-12-12, revised for iteration I04 (three built files, the rendering browser); draft 3
2026-12-12 for ADR 0015 (draft 2 2026-12-10 for ADRs 0009 to 0012, draft 1 2026-12-09). Where each container from the [C4 model](c4.md) runs, in each environment, and the
limits that keep cost bounded ([ADR 0005](../adr/0005-cost-guardrails.md)). Names in `infra/` are the source of
truth once the Terraform is first applied; this view must be updated in the same change as Terraform that alters
it.

## Environments

| Environment | Where | Purpose | Data | Who deploys |
| --- | --- | --- | --- | --- |
| **Local** | the developer's machine, `npm run dev` | build and test one card | fixtures; `AUTH_MODE=dev-open` (refused in production); the plugin doesn't connect to it (ADR 0021) | anyone |
| **Lab** | Docker Compose on one machine | reproduce scaling and failure (Q1, Q2) | fixtures | anyone |
| **Staging** | its own Google Cloud project | canary target for nightly system tests, ZAP, evals | synthetic users only | CI on merge |
| **Production** | its own Google Cloud project, one region | approved users | accounts and access records only; no design content | CI on merge, after staging smoke |

Separate projects, not separate services in one project, so a mistake in staging IAM can't reach production
data, and each has its own budget and spend cap.

**The plugin is not deployed here.** It runs in the user's Claude client and installs from the marketplace file
in this repo ([ADR 0011](../adr/0011-the-plugin-lives-in-this-repo.md)). It is the first release and declares no
hosted connector ([ADR 0021](../adr/0021-the-first-release-is-the-local-plugin.md)); one comes back in R2, with
the OAuth sign-in and a privacy policy. Kits and design packages stay in the user's repo, so no environment
stores them ([ADR 0009](../adr/0009-swash-and-prism-are-one-product.md)).

## The user's machine (the local server)

The plugin runs the local server ([ADR 0015](../adr/0015-local-first-modular-monolith.md)) as a child process of
the Claude client: `node ${CLAUDE_PLUGIN_ROOT}/dist/swash-local.js`, declared in `plugin/.mcp.json`, speaking MCP
over standard input and output, in the folder the client starts it in. It serves every tool, including those that
read or write the project.

- **What ships:** five built files of Swash's own code only, committed, and the outside packages they import,
  which Claude Code installs from npm into its copy of the plugin, from `plugin/package.json` and
  `plugin/package-lock.json` (exact versions, no install scripts, a 60-second limit; ADR 0021):
  - `plugin/dist/swash-local.js`, the server, compiled by esbuild from `apps/local` with Swash's packages, the
    knowledge corpus, the shipped rule records and the board's assets inside it (about 4.5 MB, unminified so
    stack traces stay readable);
  - `plugin/dist/swash-tune.js`, the tune panel's page script, which the server reads from beside itself and
    writes into tune pages after culori's browser build;
  - `plugin/dist/deck-pptx.js`, the PowerPoint writer `scripts/export-deck.mjs` runs, which imports pptxgenjs
    and jszip (ADR 0018);
  - `plugin/dist/page-libraries.js`, the helper that puts culori's browser build, from the installed package,
    before a page script;
  - `plugin/scripts/design-check.js`, the quick check Claude's browser tool runs on an open page, after culori
    (`scripts/design-check.mjs` writes the two as one file).
- **What it needs:** `node` on the PATH, Node 24 or later (the build's target). Claude Code's native installer
  brings no Node of its own, so a user without one sees the server fail to start (the plugin README says so).
  `verify` also needs an installed Chromium, Edge or Chrome, which it drives with the project's own Playwright or
  else the plugin's own `playwright-core` (ADR 0023), so the project needs nothing added; without a browser it
  says what to install, and `check` still works.
- **How it is released:** `npm run build:local` rebuilds all five, and `npm run check` (`local:check`) fails
  while any committed file differs from a fresh build, so a merge to `main` carries a current build. There is
  no other release step.
- **What it may reach:** the project folder, and a browser it starts for `verify` on the project's pages and
  `localhost` URLs. The server itself calls nothing outside this computer; a page the browser opens runs its own scripts.
  The board, kit, tune and review pages it writes are opened by the person from disk, and save into the design
  folder only through the browser, into a folder the person picks ([C4, on the user's machine](c4.md#level-2-on-the-users-machine)).
- **What it listens on:** nothing, until the review page is opened. While a session has the review page open, the local server also listens on 127.0.0.1, on two ports the system picks: one for the review page, one for the project's pages it shows. A background `listen` command waits there for the person's notes. All of it ends with the session ([ADR 0025](../adr/0025-the-review-page-is-served-on-this-computer.md)).

## Production (planned, MVP1-MVP2)

```mermaid
flowchart TB
    subgraph internet["Internet"]
        users["Browsers"]
        clients["Claude clients"]
    end

    subgraph gcp["Google Cloud project: production, one region"]
        subgraph edge["Google front end (managed TLS)"]
            hosting["Firebase Hosting CDN<br/>static web app: tool pages,<br/>account, admin queue,<br/>privacy policy"]
        end
        subgraph run["Cloud Run (request-based billing)"]
            api["swash-api<br/>min 0, max 3 instances,<br/>timeout 10 s, concurrency 80<br/>SA: api-runtime"]
            authz["swash-authz<br/>min 0, max 2 instances<br/>SA: authz-runtime"]
            cap["spend-cap function<br/>SA: billing-guard"]
        end
        fs[("Firestore (native mode)<br/>accounts and access only")]
        gcs[("Cloud Storage<br/>knowledge corpus + index")]
        sm[("Secret Manager")]
        ar[("Artifact Registry<br/>images by digest")]
        ops["Cloud Logging, Trace,<br/>Monitoring, budget alerts"]
        pubsub["Pub/Sub: budget topic"]
    end

    gh["GitHub Actions<br/>(Workload Identity Federation,<br/>no long-lived keys)"]

    users --> hosting
    users --> api
    clients --> authz
    clients --> api
    api --> fs
    api --> gcs
    authz --> fs
    authz --> sm
    gh --> ar
    gh --> run
    ops --> pubsub --> cap
    cap -->|"sets the pause flag;<br/>last resort: detach billing"| api
```

**Service accounts follow least privilege** (one per service, no default compute account):

| Service account | May | May not |
| --- | --- | --- |
| `api-runtime` | read token versions and write DPoP replay records in Firestore (if replay records live there; open, pending a spike), read the index bucket, write logs and traces | read secrets, touch IAM, change users or approvals |
| `authz-runtime` | read/write users, the allowlist, access requests, OAuth clients and tokens; read signing keys | read or write the index bucket |
| `billing-guard` | update the API service's scaling | anything else |
| CI deployer (via WIF) | push images, deploy revisions, shift traffic | read Firestore or secrets |

## Lab (planned, MVP5)

```mermaid
flowchart LR
    k6["k6<br/>spike and soak scripts,<br/>thresholds = Q1, Q3"] --> nginx
    subgraph compose["Docker Compose"]
        nginx["NGINX<br/>least_conn, limit_req,<br/>proxy_next_upstream"]
        a1["api replica 1"]
        a2["api replica 2"]
        a3["api replica N"]
        redis[("Redis<br/>(optional: shared cache<br/>trade-off experiment)")]
        emu[("Firestore emulator")]
    end
    nginx --> a1
    nginx --> a2
    nginx --> a3
    a1 --> emu
    a2 --> emu
    a3 --> emu
    a1 -.-> redis
    a2 -.-> redis
    a3 -.-> redis
```

What the lab proves: Q1 (spike with N replicas, latency thresholds in k6), Q2 (kill a replica mid-run; NGINX
retries the next upstream; count lost requests), Q7 (`limit_req` and the app's own rate limit both refuse a
runaway client). Production uses Google's managed load balancing instead, so the lab tests the application's
behaviour under these conditions, not NGINX itself.

## Delivery pipeline (stages from [the test strategy](../testing/strategy.md))

```mermaid
flowchart LR
    pr["Pull request<br/>npm run check, CodeQL,<br/>dependency review"] --> merge["Merge to main<br/>build, Trivy, SBOM,<br/>provenance"]
    merge --> stg["Staging<br/>canary, smoke, ZAP"]
    stg --> prod["Production<br/>canary 0% → smoke →<br/>10% → 100%, bake"]
    nightly["Nightly on staging<br/>evals, k6, Schemathesis,<br/>Stryker"] -.-> stg
```
