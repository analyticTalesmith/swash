# Tool radar

Status: accepted with ADR 0008, 2026-12-10; revised 2026-12-10 for ADRs 0009 to 0012 and 2026-12-15 for ADR 0018.

**The rule for adopting a tool:** it solves a problem Swash actually has, named by a story or quality id. A tool
with no such problem is padding, however good it is. The holds below matter as much as the adopts: each one is a
reasoned "not yet", with the condition that would change it.

Rings, as in the Thoughtworks radar:

- **Adopt:** use it now, in the slice named.
- **Trial:** use it on one bounded piece of work and keep it if it earns its place.
- **Assess:** worth a spike when its trigger appears.
- **Hold:** not for Swash, for the reason given.

## Adopt

| Tool | Problem it solves in Swash | Serves | Slice |
| --- | --- | --- | --- |
| **MCP** (Streamable HTTP, stateless) | The front door for Claude clients | A-stories, Q9 | MVP0 (built) |
| **OpenAPI 3.1, generated from the zod registry** | One machine-readable REST contract for the web, docs and fuzzing; no hand-written spec to drift | Q9, S3 | MVP1 |
| **OpenTelemetry, with the GenAI semantic conventions** | Traces per request with user, client and tool; tool calls as `execute_tool` spans; vendor-neutral, exported to Cloud Trace | Q10 | MVP1 |
| **fast-check** (property-based testing) | Colour math has infinite inputs; properties find the edge cases tables miss | M1 | MVP1 |
| **dependency-cruiser** | Enforces the context map in code: modules never import each other, packages never import apps, only the anti-corruption layer imports `vendor/` | Q14 | MVP1 |
| **k6** | Spike and soak tests with latency budgets as pass/fail thresholds | Q1, Q3 | MVP5 (small run from MVP1) |
| **Promptfoo** | Agent evals: Claude with the Swash MCP server attached, scored on whether it called the gates and whether the result passed; plus its red-team plugins for prompt injection through tool output | Q12, S3 | MVP3 |
| **Terraform** | The whole environment as code, including the spend cap | Q7, Q11 | MVP1 |
| **GitHub Actions, SHA-pinned; Dependabot** | CI/CD, and update PRs for exactly pinned dependencies and actions | Q6 | MVP1 |
| **Firestore emulator** | Real persistence in integration tests without a cloud project, for accounts, access requests and approvals (the server holds no design content, ADR 0009) | S1, U1 | MVP2 |
| **pptxgenjs** (MIT, bundled into `plugin/dist/deck-pptx.js`) | A deck exports as an editable `.pptx`: text runs, shapes, speaker notes, the kit's theme; no runtime install for the user (ADR 0018) | E.3, E.6 | PL4 |
| **`claude plugin validate`** (Claude Code) | Proves the plugin loads the way Claude Code loads it; run by hand at review, since CI has no Claude Code. `npm run plugin:check` covers the same rules in CI | A.3 | PL1 (built) |

## Trial

| Tool | Problem it would solve | Serves | Slice | Keep it if |
| --- | --- | --- | --- | --- |
| **NGINX** (local scaling lab) | The lab's load balancer in front of N replicas: least-connections balancing, `limit_req` rate limiting, retries to the next upstream, so Q1 and Q2 can be reproduced on a laptop | Q1, Q2, Q7 | MVP5 | the lab finds a scaling or failover bug the managed load balancer would also have |
| **Stryker** (mutation testing, nightly) | Measures whether tests catch bugs; replaces a line-coverage target | all S and M classes | MVP1 | it finds at least one weak assertion in the engine or auth |
| **Schemathesis** (API fuzzing from OpenAPI) | Hostile and odd inputs against every REST operation; any 500, schema violation or slow response fails | S3, Q10 | MVP2 | it runs nightly under 10 minutes without flaking |
| **Ragas** (nightly) | Measures how well Claude's design answers stay grounded in the knowledge passages Swash returns (faithfulness, context precision); recall@5 itself stays a deterministic TypeScript eval on every PR | Q13, E1 | MVP3 | its scores move when retrieval quality moves (check with a deliberately broken index) |
| **`@google/design.md`** (Google Labs' DESIGN.md linter; 0.5.0, pinned, Apache-2.0 in its `LICENSE`, no install scripts, a dev dependency only) | Tells us when Google's alpha DESIGN.md format moves: a test runs its `lint` on the DESIGN.md the project tool writes for the seedkeep fixture, and fails on any error or warning. Never bundled in `plugin/dist` (ADR 0017) | B.6, E.4 | PL3 | it fails in a quarter only when the spec moved, and a bump of it is a small change; hold it if the format is dropped or it needs a runtime dependency |
| **Tailwind CSS v4** (`tailwindcss`, 4.3.5, pinned, MIT, a dev dependency only; owner approved 2026-12-15) | Compiles the generated `design/css/tailwind.css` in a test, so the `dark:` variant and the removed default palette are proven by Tailwind's own output, not text matching; never bundled in `plugin/dist` | E.4 | PL3 | it keeps compiling the generated CSS without changes |
| **Tailwind CSS v3** (`tailwindcss-v3`, an npm alias of `tailwindcss@3.4.19`, pinned, MIT, a dev dependency only) | Proves the generated `design/maps/tailwind.config.js` loads in Tailwind v3 and its colours and dark variant come out as the tokens, as a test in `tools/test/features/light-and-dark.test.ts`; never bundled in `plugin/dist` | E.4, I.1 | PL3 | it keeps loading the config without changes; drop it when Tailwind v3 is no longer supported by the map |
| **Playwright with axe-core** | End-to-end journeys on the web front end, and its own accessibility (an accessibility product must pass its own checks). `playwright-core` already runs the plugin's design-check script on fixture pages in an installed Edge or Chrome (owner, 2026-12-12), and the plugin's own copy renders `verify`'s pages when the project has no Playwright (ADR 0023) | U1, A-stories, G.5 | MVP2; design-check in PL2 (built) | journeys stay under 2 minutes and don't flake |
| **OWASP ZAP baseline** | A passive scan of the deployed staging service for missing headers and common web flaws | S3, Q6 | MVP2 | findings are actionable, not noise |
| **Trivy, an SBOM and build provenance** | Scan the container image, publish what's in it, and attest where it was built | Q6 | MVP1 | it adds under a minute to the pipeline |
| **Langfuse** (eval traces only) | See each eval run's full trajectory (prompt, tool calls, results) when a score drops | Q12 | MVP3 | it shortens diagnosing a failed eval |
| **CodeQL** (free for public repositories) | Static security analysis of the TypeScript on every PR | S3, Q6 | MVP1 | its findings are mostly true positives |

## Assess

| Tool | Trigger that would justify a spike |
| --- | --- |
| **Envoy** (instead of or beside NGINX in the lab) | the lab needs outlier detection or circuit breaking the managed load balancer can't show |
| **Toxiproxy** | Q2 needs injected latency and dropped connections between the API and Firestore, beyond killing a container |
| **Google Cloud Armor** | real abuse appears, or the user count justifies an external load balancer's fixed monthly cost (ADR 0005) |
| **OpenFGA or Cedar** (authorization as policy) | ADR 0009 is revisited because users need to share kits across repos or teams, and access stops being "owner or admin" |
| **OpenFeature** (with an environment-variable or flagd provider) | a tool needs a staged rollout beyond the canary, or a kill switch per tool |
| **Inspect (UK AISI)** | the agent evals need sandboxed, multi-step tasks Promptfoo can't express |
| **Structurizr DSL** | the C4 diagrams drift from each other; one model generating every view would stop that (see ADR 0006) |
| **Hybrid search: pgvector or an embedding index, plus a reranker** | the retrieval eval shows recall@5 below the baseline on synonym queries, and the new approach beats BM25 on the same eval (ADR 0003) |
| **AGENTS.md** | contributors use agents other than Claude Code |
| **`claude plugin eval`** (Claude Code) | the design-package eval starts: it runs a plugin's eval suite with a no-plugin baseline arm, so assess it as the runner before writing our own |

## Hold

| Tool or cluster | Why not for Swash |
| --- | --- |
| **Orchestration frameworks** (LangGraph, OpenAI Agents SDK, ADK, CrewAI, Mastra and the rest) | The service never runs a model: the agent loop runs in the user's Claude client, through skills and plugin subagents (C4 level 1, ADR 0009). An orchestration layer would have nothing to orchestrate. |
| **Durable execution** (Temporal, Restate, Inngest, Step Functions) | The server runs no async jobs: the export queue and worker are superseded by ADR 0009. Revisit if a server job ever needs several steps that must survive a crash between them. |
| **Managed agent platforms** (AgentCore, Gemini Enterprise, Foundry) | Same reason as orchestration, and they'd tie a portable MCP server to one cloud. |
| **Model gateways** (LiteLLM, Portkey, Kong AI, Cloudflare AI Gateway) | No model traffic to route. Eval spend is capped at the provider. |
| **Guardrail models** (Llama Guard, NeMo Guardrails, Lakera) | Inputs are structured and validated by zod; there's no model output to filter. The injection risk is the knowledge corpus returned to Claude: it is curated, marked as data in tool results, and covered by Promptfoo's red-team plugins. |
| **Vector databases** (Pinecone, Weaviate, Qdrant, Milvus) | About 240 documents fit in memory; BM25 takes well under a millisecond (ADR 0003). |
| **Agent memory** (Mem0, Zep, Letta) | Kits, briefs, recipes and decisions live in the user's repo, owned by the user, not in agent memory (ADR 0009). |
| **A2A, AG-UI, agent payment protocols** | No agent-to-agent traffic, no agent front end of our own, no payments. |
| **Redis or Valkey** | Instances are stateless; tool results are cached per instance by input hash. A shared cache adds a paid service and a new failure mode for little gain. The lab may run Redis to show the trade-off. |
| **Kafka, RabbitMQ, NATS** | No queue at all: the export queue (Cloud Tasks) is superseded by ADR 0009. |
| **Kubernetes, Istio, Kong Gateway** | Cloud Run gives autoscaling, revisions and traffic splitting without a cluster to run. |
| **Vault** | Secret Manager does the job inside the one cloud Swash runs on. |

## Where each adopted tool shows up in the architecture

- **Containers and deployment:** OpenTelemetry (every container), Terraform (all of it), NGINX (the lab only).
  See [deployment.md](deployment.md).
- **Quality pipeline:** fast-check, dependency-cruiser, Stryker, Schemathesis, Playwright, ZAP, Trivy, CodeQL,
  k6, Promptfoo, Ragas, `claude plugin validate`. See [docs/testing/strategy.md](../testing/strategy.md) for the stage each runs in.
- **Boundaries:** dependency-cruiser enforces [modules.md](modules.md); the security tools test the crossings
  in [trust-boundaries.md](trust-boundaries.md).
