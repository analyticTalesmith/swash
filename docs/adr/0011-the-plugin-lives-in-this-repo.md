# 0011: The Swash plugin lives in this repo, as its own context

**Status:** accepted, 2026-12-10 (owner decision in chat: a plugin folder in Swash, as a full build of a
dedicated plugin); its built-ins-only rule for plugin code is superseded by
[0015](0015-local-first-modular-monolith.md), and its "no network" rule is narrowed to "nothing leaves this computer" by
[0025](0025-the-review-page-is-served-on-this-computer.md)

## Context
ADR 0009 made the Swash plugin the local half of one product: everything that reads or writes the user's repo
runs there, and the hosted server adds the pattern library, the generators and the design surfaces. It did not
say where the plugin is built. Prism's plugin lives in its own repo; building Swash's there and moving it later
would mean moving it twice, and moving all of Prism first would delay the slice we want to measure.

## Decision
- The Swash plugin is built in `plugin/` in this repo, as a full, dedicated plugin: manifest, skills, hooks,
  scripts and the MCP connector to the hosted server. A marketplace file at the repo root lists it for local
  installs.
- It is a new bounded context, **Plugin**, on the context map. Its published contracts are the `design/`
  package format and its story and criterion ids, the `.swash/` marker, question and state files, and the
  connector's server URL.
- Plugin scripts run on the user's machine with Node built-ins only: no packages, no network except the MCP
  connector Claude itself drives, and no model calls.
- The connector points at the hosted server on Google Cloud, signed in with OAuth. Until
  OAuth sign-in ships, it points at `SWASH_SERVER_URL` or the local dev server, and the plugin is
  not published.
- Prism's local engine is ported in later, with provenance in `docs/sources.md`.

## Consequences
- One repo holds both halves, so a contract change between them is one pull request with both sides' tests.
- `npm run check` gains a plugin check that refuses a plugin Claude Code would fail to load.
- The C4 container view and the context map gain the plugin; both are updated in the change that adds it.
- **Revisit if** the plugin needs its own release cadence or contributors who should not see the server code.
