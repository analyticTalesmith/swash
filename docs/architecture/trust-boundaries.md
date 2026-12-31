# Trust boundaries and threat model

Status: draft 4, 2026-12-12, revised for iteration I04 (F15 the rendering browser, F16 the page panels, the three
built files); draft 3 2026-12-12 for ADR 0015 (draft 2 2026-12-10 for ADRs 0009 to 0012, draft 1 2026-12-09). A data-flow diagram with its
trust boundaries, then STRIDE per boundary crossing, then the risks specific to an MCP server that agents call,
the plugin that runs on the user's machine, and the library's content. Every mitigation names the test or check
that proves it, so this document and the [test strategy](../testing/strategy.md)'s risk classes (S1-S5) stay
one list. Review it whenever a change adds a data flow that crosses a boundary.

**What changed in draft 2.** Swash is one product with a local half and a thin hosted half
([ADR 0009](../adr/0009-swash-and-prism-are-one-product.md)). The server holds no user design content and makes
no model calls. Its data is accounts and access only: users and the approval allowlist, access requests, OAuth
clients and tokens, DPoP replay records (or server nonces; open, settled by a spike), and
rate-limit counters. Kits, briefs, recipes, decisions and design packages live in the user's repo (`design/`).
The Swash plugin ([ADR 0011](../adr/0011-the-plugin-lives-in-this-repo.md)) runs in the user's
Claude client, on the user's machine. Server-side kits, the export queue and worker, and any server writes to a
user's GitHub or Figma are superseded, and so are the threats that existed only because of them.

## Data flows and boundaries

Dashed boxes are trust boundaries: data crossing one is untrusted until checked on the inside.

```mermaid
flowchart TB
    subgraph tb1["TB1: User's machine (the user's trust domain; untrusted to the server)"]
        browser["Browser"]
        client["Claude client"]
        agent["Agent (the model)<br/>writes tool arguments;<br/>may be prompt-injected"]
        subgraph tb1a["TB1a: Swash plugin code (ours, runs with the user's rights)"]
            plugin["Skills, hooks, scripts<br/>Node built-ins only,<br/>nothing leaves this computer,<br/>no model calls"]
            local["Local server (built file)<br/>every tool, over stdio;<br/>nothing leaves this computer,<br/>no model calls"]
        end
        renderer["Rendering browser<br/>(the project's playwright or the plugin's<br/>playwright-core, an installed Chromium, Edge or Chrome)"]
        subgraph tb1b["TB1b: A page opened from disk (file://)"]
            panels["Tune and review panels<br/>(ours, built)"]
            artifact["The artifact's own scripts<br/>(written by the agent)"]
        end
        repo[("User's repo<br/>design/,<br/>code and tests")]
    end

    subgraph tb2["TB2: Google front end and Cloud Run ingress"]
        ingress["HTTPS ingress<br/>(TLS terminated by Google)"]
    end

    subgraph tb3["TB3: Swash services (trusted code, least-privilege identities)"]
        api["Tools API<br/>pattern library, generators"]
        authz["Authorization server"]
    end

    subgraph tb4["TB4: Account data (no design content)"]
        accounts[("Users and allowlist, access requests,<br/>OAuth clients and tokens, DPoP replay<br/>records or nonces, rate-limit counters")]
    end

    subgraph tb5["TB5: Third parties"]
        google["Google identity"]
        cimd["Client's CIMD document<br/>(any URL on the internet)"]
        sources["Library sources<br/>(public design knowledge)"]
    end

    subgraph tb6["TB6: Supply chain"]
        ci["GitHub Actions"]
        deps["npm packages, vendored engine"]
        market["This repo's marketplace<br/>(plugin distribution)"]
    end

    agent --> client
    client --> plugin
    plugin -->|"F11 read and write design/"| repo
    client -->|"F14 MCP over stdio,<br/>tool arguments from the agent"| local
    local -->|"F11 local tools read and<br/>write the project folder"| repo
    local -->|"F15 verify: render plan,<br/>project pages, localhost URLs"| renderer
    renderer -->|"F15 evidence"| local
    browser -->|"F18 the review page and notes,<br/>on 127.0.0.1, while a session has it open"| local
    panels -->|"F16 Save: token files, CSS,<br/>notes, via File System Access"| repo
    browser -->|"F1 requests, tokens"| ingress
    client -->|"F2 MCP calls, tokens, DPoP proofs,<br/>small values, job descriptions"| ingress
    ingress --> api
    ingress --> authz
    authz -->|"F3 OIDC"| google
    authz -->|"F4 fetch client metadata"| cimd
    api -->|"F5 scoped by principal"| accounts
    authz -->|"F5"| accounts
    api -->|"F7 tool results, library passages"| client
    ci -->|"F8 images, deploys"| tb3
    deps -->|"F9 code"| ci
    market -->|"F10 plugin install and updates"| tb1a
    sources -.->|"F13 synthesised by the curator,<br/>originality check"| ci
```

What to notice:

- **Nothing the user wrote crosses TB2 except small values and job descriptions.** Files, kits, packages and
  test output stay inside TB1. Queries to the pattern library describe the job and the component, never the
  user's files.
- **F6 is retired.** It was the export queue (Cloud Tasks) to the export worker; both are superseded by ADR 0009.
  Token export is done locally by Claude from generator output.
- **TB1a is new.** Plugin code is ours but runs on the user's machine with the user's rights, so it is a
  supply-chain risk for the user, not for the server. Since ADR 0015 it includes the local server, compiled from
  this repo's packages (with the vendored ThemeWorks engine), and since ADR 0021 the outside packages its compiled
  files import (zod, the MCP SDK, yaml, culori, fuse.js, postcss, parse5, typescript, pptxgenjs, jszip, playwright-core and
  their dependencies, 33 in all), which Claude Code installs from the npm registry onto the user's machine when it
  installs the plugin, pinned by `plugin/package-lock.json`'s versions and integrity hashes, with install scripts
  off. The page scripts (the tune panel's `plugin/dist/swash-tune.js`, the quick check
  `plugin/scripts/design-check.js` and the render script) get culori's browser build from that installed copy.
- **F15: `verify` starts a browser** on the user's machine, from the project's own `playwright` or
  `playwright-core` (code the project already trusts, loaded from its `node_modules`), else from the plugin's own
  `playwright-core` (TB1a, ADR 0023), and opens the project's
  HTML files and `localhost` URLs in it. A page runs its own scripts there, with whatever network the page
  reaches; the evidence they return is untrusted input to `verify`.
- **TB1b: a page opened from disk** holds our panels (the tune panel, the review panel) beside the artifact's
  own scripts, which the agent wrote. F16 is the panels writing back into the design folder the person picks,
  through the browser's File System Access API, with the browser's own permission prompt. In Live the review page also frames a listed page's running app (F17).
- **F18: the review page served on this computer.** While a session has the review page open, the local server also listens on 127.0.0.1, on two ports the system picks: one for the review page, one for the project's pages it shows. A background `listen` command waits there for the person's notes. All of it ends with the session ([ADR 0025](../adr/0025-the-review-page-is-served-on-this-computer.md)).
- **TB4 no longer has per-tenant design partitions.** Tenant isolation now protects only account and token
  records.
- **The plugin declares no hosted connector** (ADR 0021): `npm run plugin:check` refuses a connector by address.
  When R2 brings one back, it signs in with OAuth (PKCE, CIMD).

## STRIDE per crossing

| Flow | Threat (STRIDE) | Example | Mitigation | Proof |
| --- | --- | --- | --- | --- |
| F1, F2 | **S**poofing | stolen access token used from another machine | DPoP-bound tokens; short lifetimes; token version for revocation | token matrix incl. replay from a second key (S2, Q5) |
| F2 | **T**ampering | agent puts another user's id in arguments to act as them | the user only from the token; arguments never carry a user or tenant id | token matrix (S2); no tool reads per-user data, so there is nothing else to reach |
| F2 | **D**enial of service | runaway agent loop, huge bodies | 64 KB body limit, rate limit per user and client, 10 s timeout, max instances, spend cap | body-limit test, rate-limit test, k6 in the lab (S3, Q7) |
| F2, F7 | **I**nformation disclosure | stack trace or input echoed in an error | error bodies carry only a code and a reference id | error-body test (S4, Q10) |
| F1-F7 | **I**nformation disclosure | tokens or tool arguments in logs | log-field allowlist enforced in code | log-shape test (S4, Q10) |
| F2 | **I**nformation disclosure | a skill sends the user's file contents to the server in a query | queries describe the job and the component, never the user's files; plugin scripts have no network | the design-package skill's connected scenario: the server's logs show the knowledge calls and none of the user's file contents (Q10 allowlist test) |
| F3 | **S**poofing | forged ID token | verify Google's signature, issuer, audience, nonce | integration test with a local issuer and wrong keys |
| F4 | **T**ampering, **E**levation | CIMD URL points at internal metadata (SSRF) or redirect URI swapped | SSRF-safe fetch (https only, no private ranges, size and time limits); redirect URI must match the document exactly | resolver tests with hostile URLs |
| F5 | **E**levation of privilege | a non-admin moves a user, or one user reads another's tokens or access request | the principal only from a verified token; admin scope on approval actions | approval scenarios; token matrix (S2). The registry-wide cross-tenant matrix is superseded with server-side kits (ADR 0009) |
| F5 | **S**poofing | a DPoP proof replayed within its lifetime | replay records or server nonces | open: a spike decides which, in a decision record |
| ~~F5~~ | ~~**I**nformation disclosure~~ | ~~one tenant's kits read by another~~ | no longer applicable: the server stores no kits (ADR 0009) | none needed |
| ~~F6~~ | ~~**R**epudiation~~ | ~~export run twice, or nobody knows who asked~~ | no longer applicable: the export queue and worker are superseded (ADR 0009) | none needed |
| Admin actions | **R**epudiation | approval or revocation with no record | `decidedBy`, `decidedAt`, an audit log line per decision | approval scenarios assert the audit line |
| F8, F9 | **T**ampering | malicious action or dependency | SHA-pinned actions, exact-pinned packages, secret scanning, Workload Identity Federation (no stored keys), image scan, provenance | pinned-action lint, workflow lint, secretlint, history scan (`npm run scan:history`), Trivy (S5, Q6) |
| F10 | **T**ampering, **E**levation | a plugin change adds code that reaches the network, imports a package, or calls a model on the user's machine; or a package installed from npm with the plugin is tampered with or carries terms the user hasn't seen | plugin scripts import only `node:` built-ins and relative files; the compiled files hold only this repo's reviewed code and import only the packages `plugin/package.json` declares, at the repo lockfile's exact versions; Claude Code installs them from `plugin/package-lock.json` (integrity hashes) with install scripts off, `playwright-core` among them, which downloads no browser and drives the installed Edge or Chrome for `verify` when the project has no Playwright of its own (ADR 0023); the plugin ships from this repo under the same review and CI as the server | plugin check in `npm run check` refuses any other import in plugin source, every script but the four compiled files in `dist/` (S5, `refuses-a-plugin-script-that-imports-a-package`), an import of a package the plugin doesn't declare, and a copyleft or unknown licence in its lockfile; `npm run local:check` refuses a compiled file that is not exactly a fresh build; the clean-install test installs from the lockfile and runs every tool |
| F11 | **T**ampering | a plugin script reads or writes the user's files outside the repo | plugin scripts resolve paths inside the repo and use Node built-ins only | `npm run plugin:check`; each script's tests on temp repos |
| ~~F11, F12~~ | ~~**D**enial of service~~ | ~~the done gate blocks wrongly and traps the user's session~~ | no longer applicable: the done gate was rejected by the owner 2026-12-11: evals found a clear definition of done and small tasks enough | none needed |
| ~~F12~~ | ~~**T**ampering~~ | ~~the build edits the acceptance tests so they pass~~ | no longer applicable: the done gate was rejected by the owner 2026-12-11: evals found a clear definition of done and small tasks enough | none needed |
| ~~F12~~ | ~~**E**levation of privilege~~ | ~~the gate runs a command the user didn't choose~~ | no longer applicable: the done gate was rejected by the owner 2026-12-11: evals found a clear definition of done and small tasks enough | none needed |
| ~~F12~~ | ~~**R**epudiation~~ | ~~"stopped" reported as "done"~~ | no longer applicable: the done gate was rejected by the owner 2026-12-11: evals found a clear definition of done and small tasks enough | none needed |
| F14 | **T**ampering | the agent passes arguments that make a local tool read or write outside the project | each tool's input is parsed by its zod schema before it runs; a local tool gets the project root from the server, never from an argument | `returns-a-plain-error-for-bad-input`; `refuses-a-path-outside-the-project` and `refuses-a-file-system-root-as-the-project` (`check-text-units`), `refuses-a-layer-outside-the-project`, `refuses-a-layer-that-links-outside-the-project` and `refuses-a-changed-file-outside-the-project` (`validate-design-folder`), `refuses-to-write-through-a-link-that-leads-out-of-the-generated-folder` (`project-tokens`), and for `DESIGN.md`, the one generated file at the repo root, a test of the same refusal in `design-md.test.ts` |
| F14 | **T**ampering | a `design/history/` record in the repo, edited or brought in by a clone, makes going back write a file the person didn't mean | going back runs only when asked; paths are plain ones from the project root; hidden files, `design/` and anything outside the project are refused by their real path; each copy must match its recorded hash; the current files are kept first | `goes-back-only-inside-the-project`, `refuses-a-record-that-was-tampered-with` (`design-history`) |
| F15 | **I**nformation disclosure, **S**poofing (SSRF) | the agent names a remote or internal URL, so the user's browser fetches it with the user's network and cookies | the render plan takes only `http` or `https` URLs on `localhost`, `127.0.0.1`, `[::1]` or `*.localhost`; file pages come only from the project's own listed files | `plans-a-local-url-and-refuses-any-other` (`render-and-verify`) |
| F15 | **T**ampering | the agent hands `verify` evidence from an older page, or for only some widths, so a page passes unrendered | evidence must match a plan id, width and theme the check asked for; the plan id changes with the page; a missing width keeps the verdict incomplete. Evidence made up for the current plan can't be told apart, so `verify` renders itself whenever a browser can start and ignores what it was given; with no browser, the verdict is never clean and says Swash did not render the page. A render that fails for another reason is an error | `refuses-evidence-from-a-changed-page`, `stays-incomplete-while-a-width-is-missing`, `made-up-evidence-cannot-make-a-page-clean`, `evidence-from-elsewhere-is-never-clean`, `keeps-a-failed-render-an-error-despite-evidence` (`render-and-verify`) |
| F15 | **E**levation of privilege | `verify` loads `playwright` from the project, so a compromised package there runs | none in Swash: it is the project's own dependency, which the project's builds and tests already run with the same rights; `verify` runs only when called. With no Playwright in the project, the plugin's own `playwright-core` runs instead, under F10's controls | none: an accepted risk, the same as running the project's tests |
| F16 | **T**ampering | the person picks a folder that is not this project's design folder, and a save overwrites another project's tokens | the panel checks that the picked folder holds this very page, or saves nothing | `refuses-a-folder-that-is-not-this-project-s-design-folder` (`review-page`), with the picker stubbed |
| F16 | **T**ampering, **E**levation of privilege | the artifact's own scripts, on the same `file://` page as a panel, use the folder the person granted to write anywhere in the design folder | the panels hold the folder handle only after the person picks it and the browser grants write; nothing else is in place | open: not verified in a real browser with a real picked folder; the browser tests stub the File System Access API |
| F16 | **T**ampering | a project script in a framed file copy, artifact copy, component sample or variation of one sends made-up notes to the review page | drawn copies have no scripts; a component's frame is sandboxed to scripts, same origin and forms, so it cannot navigate the review page or open windows; the review page, not the frame, says what a note is on; the notes file is parsed when read, and Claude says back what it understood before acting | `keeps-a-component-s-script-in-its-own-frame` (`make-one-component`); open for a made-up note about the frame's own item |
| F17 | **S**poofing, **T**ampering, **E**levation of privilege | in Live, the review page frames the running app of a listed page; the app's scripts try to read the page or its notes, steer it elsewhere, or send it made-up messages | only the addresses `design/swash.json` accepts (`localhost`, `127.0.0.1`, `[::1]`) are framed; the frame is another origin, sandboxed to scripts, same origin, forms and modals, with no top navigation or pop-ups and no referrer; the review page ignores messages from that frame; an app that forbids framing is offered in its own tab | `shows-the-running-app-live`, `opens-an-app-that-refuses-a-frame-in-its-own-tab` (`see-it-still-or-live`). Open: an app that redirects off the machine stays in its frame |
| F18 | **S**poofing, **T**ampering, **E**levation of privilege, **I**nformation disclosure | a website, a project page or a made-up host name sends notes Claude acts on, or reads project files | exact host, own origin, a secret per run, a separate read-only address for the project's pages, only shown kinds of file by their real path, parsed and size-limited notes, every word shown before it goes, only the person's press sends | `connected-review-page.feature`. Accepted: a single note on the page in view goes without a list, so a page's script could alter its words beside the button; other accounts on the computer can read the shown pages and might see the wait's key; another program run by the same person can do what they can |
| F16, F18 | **T**ampering, **I**nformation disclosure | an edited or cloned `controls.json` puts code or an outside address into a page through a slider | parsed strictly when the board is written and again when served; listed properties, characters and functions only; values reach the page only through `setProperty` | `pageControls.test.ts` |
| F16, F18 | **S**poofing | a project page's script asks for sliders, or for a version to be made real, in the person's name | a frame can only open the asking box, after a real press in the page on screen; a request for sliders or for a kept version inside a frame's notes is dropped, connected and from disk; where the sliders were is taken from the review page, never from the frame; only the person sends | "does not let a page's own script ask, or open the box over the person", "takes no place and no request for a version from the page's own script" (`play-with-a-design-in-a-browser.test.ts`) |
| F13 | **T**ampering (legal and trust) | a library entry copies a source's wording, examples or structure, and the server redistributes it to every user | entries are our own synthesis of at least two sources; provenance in a sources register; a deterministic check refuses shared runs of wording above a threshold (ADR 0012) | the originality check; the existing corpus through its audit. The threshold is open, tuned on the originality check |

## Risks specific to an MCP server for agents

Mapped to the OWASP Top 10 for LLM applications and its agentic guidance, from the server's side:

| Risk | How it could hit Swash | Mitigation | Proof |
| --- | --- | --- | --- |
| **Prompt injection through tool output** (indirect injection) | a library passage contains instructions the agent follows in the user's session, where it can edit the user's repo | the library is curated and versioned in this repo, reviewed per entry, and passes the originality check (ADR 0012); passages are returned as data with their pattern id; no tool returns text fetched from the open web or user content | Promptfoo red-team cases in the agent evals (E1, Q12) |
| **Confused deputy / token passthrough** | the server forwards the user's token to another API, or accepts tokens meant for another resource | the API accepts only tokens whose audience is Swash; Swash never calls another API with the user's token, and never writes to a user's GitHub or Figma (ADR 0009) | token matrix includes a wrong-audience token |
| **Excessive agency** | a tool changes or deletes data the user didn't intend | the server has no write tools over user data; writes to the user's repo happen locally, through the user's own Claude | none needed on the server; plugin scripts write only the `design/` package; the one exception is `board` with `restore`, which puts a listed page's own files back |
| **Tool poisoning / rug pull** | a tool's description changes to steer agents | tool descriptions live in the registry under review; schema and description snapshots fail on change | contract snapshot (C1) |
| **Unbounded consumption** | agents call in loops | rate limits, instance ceiling, spend cap; the server makes no model calls | Q7 tests and the game day |
| **Sensitive information disclosure** | one user's data appears in another's results | tool results depend only on their input and the shared library; the server stores nothing per user that a result could carry | log-shape test (S4) |
| **Supply chain on the client** (plugin) | the plugin carries code that runs on every user's machine, and its install brings 32 npm packages onto it | plugin scripts use Node built-ins only; the compiled files hold only our code; the npm packages are pinned by the plugin's lockfile (exact versions, integrity hashes), installed without scripts, with allowed licences only; no network at run time, no model calls, no personal data; one repo, one review | plugin check (S5); `npm run local:check`; the clean-install test |

Harvesting eval cases from users' gate findings onto the server is not part of this model. It would be a later,
separate opt-in (not planned yet) with its own consent note and its own rows here.

## Boundaries in the code

The same boundaries appear as module rules in [modules.md](modules.md), enforced by dependency-cruiser: only
the Access context creates a `Principal`; only the anti-corruption layer imports vendored code. The plugin
check enforces that plugin scripts import only `node:` built-ins and relative files; exactly three built files
are exempt, `plugin/dist/swash-local.js`, `plugin/dist/swash-tune.js` and `plugin/dist/deck-pptx.js`, and
`npm run local:check` proves each, and `plugin/scripts/design-check.js`, is exactly a fresh build of this repo. The old rule that only the
tenant store reaches Firestore was for design data, which the server no longer holds; which module owns access
to account data is open until [modules.md](modules.md) is revised for ADR 0009.
