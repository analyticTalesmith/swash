# 0023: The plugin renders with its own playwright-core when the project has none

**Status:** accepted, 2026-12-20 (owner, approving the `playwright-core` dependency, its decision record and the
threat-model line). Builds on
[0021](0021-the-first-release-is-the-local-plugin.md).

## Context

The `verify` tool renders the pages a check's render plan names in a real browser, so the rules only a rendered
page can show (contrast, text size, touch targets, content that fits the canvas) are measured by the tool. Until
now it loaded `playwright` or `playwright-core` from the project only. The first installed run (2026-12-19) was in a
Python project with no `package.json`: Edge and Chrome were installed, but `verify` refused with "Install
playwright or playwright-core in the project", so the rendered checks were judged by eye.

The plugin installs its outside packages from npm with Claude Code, at exact versions from its own lockfile, with
install scripts off (ADR 0021). Asking a person to add a Node package to a project that isn't a Node project, only
so a design tool can drive their browser, is the wrong cost to put on them.

## Options

- **Do nothing.** A non-Node project cannot be verified by the tool; the skills fall back to Claude's own browser
  and the quick check.
- **The plugin declares `playwright-core`** (Apache-2.0), used when the project has no Playwright of its own. It
  downloads no browser (that is the `playwright` package's install step, and install scripts are off); it drives
  the installed Edge or Chrome by channel.
- **The plugin's own small driver** over the browser's DevTools protocol: no dependency, but launching, finding the
  browser on three platforms, pages, viewports and evaluation are code we would keep.

## Decision

The second option.

1. **`playwright-core` 1.65.2** (Apache-2.0, no dependencies, no install script) is declared in
   `plugin/package.json` at the version the repo's lockfile resolves (the one the tests run), with its integrity
   hash in `plugin/package-lock.json`. `npm run plugin:check` holds it to that version and its licence to the
   allowed list.
2. **The project's own Playwright wins.** `verify` loads `playwright` or `playwright-core` from the project first,
   as before: it is the version the project tests with. Only when the project has neither does it import the
   plugin's own.
3. **No browser is downloaded.** It tries a Playwright-managed Chromium, then Edge, then Chrome by channel; with
   none it says to install Edge or Chrome and that the project needs nothing added.

## Consequences

- A project of any kind can be verified by the tool when Edge or Chrome is installed.
- **Cost accepted:** about 14 MB more on disk in the plugin's `node_modules` (2.4 s for the whole install from an
  empty npm cache, measured 2026-12-20, well inside Claude Code's 60 seconds); one more package in the threat
  model's F10 row, installed from npm on the user's machine.
- Playwright's releases are frequent; the version is frozen by the lockfile and moves only with the repo's own.

## How we'd know it was wrong

- The clean-install test's install time nears 60 seconds, or a Playwright release needs an install step.
- Real runs show `verify` failing to start Edge or Chrome where they are installed, more than once.
- **Revisit when:** the browser-driving work (Playwright as the browser) is specified, which may
  hand rendering to Claude's own browser tools instead.
