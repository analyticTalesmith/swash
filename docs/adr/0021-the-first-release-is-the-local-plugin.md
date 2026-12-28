# 0021: The first release is the local plugin; the hosted service comes after

**Status:** accepted, 2026-12-19 (owner); proposed 2026-12-15. The owner's direction: release the local plugin
first, as the major milestone, and account for the hosted work after; get something up that works reliably and is a
useful tool for people to use when designing. Supersedes the last consequence of
[0015](0015-local-first-modular-monolith.md) (the hosted connector stays in the plugin, unused until OAuth ships)
and moves the hosted slices (MVP1, MVP2, MVP5) from R1 to R2. Builds on [0015](0015-local-first-modular-monolith.md). Its "no network" is narrowed to "nothing leaves this computer" by [0025](0025-the-review-page-is-served-on-this-computer.md).

## Context

The local half already does the whole job. The plugin runs `apps/local`, which serves all 16 registry tools over
stdio with no account and no network; the 14 skills use it, and the marketplace file installs the plugin from
this repo. The hosted half waits on a cloud project, Terraform, Google sign-in and OAuth, none of which a user
needs to design with Swash: the hosted server would serve only `anywhere` tools, which the local server already
serves. The plugin still declares the hosted connector, so anyone who installs it without our API running sees a
connector that fails.

The hosted work was also meant to show OAuth, PKCE, CIMD and DPoP. Swash is a weak place for that: a design tool
that runs on the user's machine gains nothing from a sign-in.

## Options

1. **Hosted first, as planned** (R1 = MVP1 and MVP2): nothing reaches a user until the cloud and OAuth exist.
2. **Both at once:** the release waits on the slower half, and the two compete for the same builds.
3. **The local plugin is the first release; hosted after** (chosen): ship what already works, made reliable, and
   keep the hosted design as approved specs to pick up later.

## Decision

- **R1 is the local plugin.** The first public release is the Swash plugin installed from this repo's
  marketplace, running its local server. It needs no account, no cloud and no network to design.
- **The hosted connector leaves the plugin.** `plugin/.mcp.json` declares only `swash-local`. The plugin's and
  marketplace's descriptions say what it is: local tools, skills and a pattern library on your machine.
- **The hosted work is kept, not deleted.** Its cards move to the icebox with their approved specs intact (they
  are the notes on how to do it), each with a `revisit_if`. `apps/api` stays as built and tested, and the
  architecture views keep showing it as planned.
- **"Works reliably" is the release bar:** a clean install from the marketplace runs a real request end to end,
  the repo passes the pre-public hardening checks, and the release has a version, a changelog and install steps.
- **The plugin ships only Swash's own code; its dependencies install from npm.** The build compiles our code
  (the local server, the deck writer, the check and the tuner) and leaves every outside package out of the output.
  `plugin/package.json` and its lockfile pin those packages to exact versions, and Claude Code installs them from
  npm when it installs the plugin, so each reaches the user from npm under its own licence and this repo
  redistributes none of them. A check fails the build on any copyleft or unknown licence among them. (Owner,
  2026-12-19, choosing source only, with dependencies fetched at install.)
- **Order of release:** `initial-mvp` merges into `main` before the release is tagged, on the owner's yes.
  Making the repo public and tagging the release are the owner's.

## Consequences

- MVP1, MVP2 and MVP5 become R2. Their stories (sign-in, approval, revoke, OAuth, deploy, rollback, spend cap) stay
  on the story map, unchanged in wording.
- Built hosted work stays out of `initial-mvp` until R2: the privacy policy work is not merged, because it serves its page
  from the API. Its branch is kept.
- A privacy policy for a plugin that sends nothing anywhere is short. If a marketplace listing asks for one, it
  becomes a card then.
- Claude Code's install has limits: published packages only, exact versions, no install scripts and a 60-second
  timeout; a failed install still loads the plugin, without its server. The clean-install test proves the install
  on every change. A spike on 2026-12-19 installed a two-dependency plugin into a throwaway Claude config on Windows
  and its copy ran with both packages in place.
- **What would prove this wrong:** users need something only a server can give (shared kits, a library that
  updates without reinstalling), or the plugin's size or Node requirement stops people installing it. Either
  brings the hosted slices forward.
