# 0015: Local first, as a modular monolith with two front doors

**Status:** accepted, 2026-12-12 (owner, for this record and the cards that follow from it). The owner asked
for the local version first, built as a modular monolith ready to move to a hosted MCP server with OAuth. Supersedes the placement rule of [0009](0009-swash-and-prism-are-one-product.md)
(generators only on the server) and the built-ins-only rule for plugin code in
[0011](0011-the-plugin-lives-in-this-repo.md). Builds on [0001](0001-one-registry-three-front-doors.md). Its last consequence (the hosted connector stays in the
plugin) is superseded by [0021](0021-the-first-release-is-the-local-plugin.md).

## Context

Prism already works locally: a stdio MCP server with its checks, context, generators and the `design/` folder
model, its staged skills and its browser checks, about 11,000 lines with 34 feature files. Swash planned to
port it into plugin scripts limited to Node built-ins, with generators only on the hosted server. That made
every port a rewrite or a bundle question, and kept the plugin from offering Prism's tools at all. The hosted
server also waits on a cloud project and OAuth, so nothing reaches a user until both exist.

## Options

1. **Plugin scripts with built-ins only, generators hosted** (0009, 0011): Prism's tools can't come in as they
   are, and a user needs the hosted server for anything computed.
2. **Port Prism as is** under one package and sort it out later: fast, but two structures side by side, and the
   move to hosting becomes a rewrite.
3. **A modular monolith, local first** (chosen): bounded-context modules behind one tool registry, served now by
   a local stdio server that the plugin runs, and later by the hosted HTTP server with OAuth.

## Decision

- **Modules** live in `packages/`, one per bounded context. A module imports another only through its public
  `index.ts`, never its internals:
  - `knowledge`: the library and its search (exists);
  - `engine`: deterministic generators and verifiers (exists, vendored ThemeWorks);
  - `design`: the `design/` folder model, the rules data, the token model and their schemas (from Prism);
  - `checks`: static checks of code and the rendered checks (from Prism, with `design-check`);
  - `system`: what builds and changes a project's system: context, directions, project tokens (CSS,
    Tailwind, shadcn), apply and sync (from Prism);
  - `surfaces`: the board, tune and review pages and their browser bundles (from Prism).
- **One registry** (0001). Each tool says where it may run: `anywhere` (pure, as today) or `local` (it reads or
  writes the project folder the local front door is given).
- **Two front doors built from the registry:**
  - **local, now:** `apps/local`, a stdio MCP server and command line, built by esbuild into one self-contained
    file the plugin runs with `node`. Users install nothing.
  - **hosted, later:** `apps/api`, the HTTP MCP and REST server, with OAuth. It serves only `anywhere` tools,
    so the hosted server still holds no user design content (0004, 0009).
- **Plugin code** may be built output of this repo (the local server, browser scripts) as well as scripts with
  Node built-ins. Plugin source still imports no npm package at run time except through that build.
- **Where tools overlap,** one wins: the engine's vendored generators (ramp, type scale, contrast) stay; Prism's
  copies of the same job are dropped, and Prism's callers use the engine.

## Consequences

- Prism's code comes in by module, with its tests and feature files, and provenance in `docs/sources.md`.
- The plugin ships a built file, rebuilt by a script and checked for staleness in `npm run check`.
- Moving to hosting is a deployment and auth change for `anywhere` tools, not a rewrite. `local` tools stay
  local for good.
- The connector to the hosted server stays in the plugin, unused until OAuth ships.
