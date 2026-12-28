# 0007: A risk-based test portfolio: honeycomb with a trophy's base

**Status:** accepted, 2026-12-10 (owner decision in chat)

## Context
Test-driven development produces many tests. Without a rule for which to keep, a suite grows into slow,
brittle checks of implementation details, while the risks that matter (tenant isolation, token handling,
user-visible behaviour, tool contracts) are covered by accident or not at all. Line-coverage targets make this
worse by rewarding tests that execute code without checking it.

## Decision
Adopt [docs/testing/strategy.md](../testing/strategy.md):
- Shape: a wide static base, a thin unit and property layer for engine math, most tests at integration through
  a front door, few acceptance scenarios, system tests off the PR path.
- Tests are chosen by risk class; each class has a required proof. Security and parity proofs are generated
  from the tool registry so new tools can't skip them.
- Every escaped bug gets a failing regression test first.
- Vendored ThemeWorks code that a tool can reach is tested to the same standard as our own, with the inputs
  our schemas accept; its upstream tests are candidates, not proof (they were also written by Claude and missed
  the three bugs found on day one).
- The PR suite stays under 60 seconds; slower tests move to merge, nightly or lab stages.
- Suite quality is measured by requirement coverage and a nightly mutation score, not line coverage.

## Consequences
- A card's test plan names its risks before code is written, so review can check required proofs exist.
- Generators for the security matrices are an up-front cost (the cross-tenant suite and the token matrix).
- Mutation testing adds a nightly job and a new tool (Stryker), trialled first (tool radar).
