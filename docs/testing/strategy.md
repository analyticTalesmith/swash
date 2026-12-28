# Test strategy: a risk-based honeycomb with a trophy's base

Status: accepted, 2026-12-10 (decision record [0007](../adr/0007-risk-based-test-portfolio.md)); revised
2026-12-10 for ADRs 0009 to 0012. Changes to it go through a decision record.

The suite exists to answer one question fast: **did this change break something a user, an attacker or an
operator would notice?** A test that can't fail for one of those reasons is cost without value, however much
coverage it adds.

## The shape

Two published shapes, combined for a service like Swash:

- **The testing trophy** (Kent C. Dodds): a wide **static** base (types, schemas, lint), a thin unit layer, the
  most weight on **integration**, and a few end-to-end tests. It fits code whose bugs live where parts meet.
- **The testing honeycomb** (Spotify): for services, most tests are **integrated** (one service, real
  collaborators in a disposable form), with few tests of implementation details and few tests that span
  several deployed services.

Swash takes the trophy's static base and the honeycomb's thick middle, and adds a thin layer of **property
tests** where the risk is mathematical (colour science):

```mermaid
flowchart TB
    sys["<b>System</b> (off the PR path)<br/>k6 load, chaos, canary smoke,<br/>agent and retrieval evals, ZAP"]
    acc["<b>Acceptance</b> (few)<br/>Gherkin scenarios through a front door"]
    int["<b>Integration</b> (most)<br/>createApp().request(), the MCP client,<br/>emulators; security matrices generated<br/>from the tool registry; plugin hooks<br/>run on fixture repos"]
    prop["<b>Unit and property</b> (thin)<br/>pure engine math: fast-check properties,<br/>tables of known values"]
    stat["<b>Static</b> (wide, cheapest)<br/>tsc, zod schemas, dependency rules,<br/>secretlint, private-data scan,<br/>pinned actions, board check,<br/>plugin check, originality check"]
    sys --- acc --- int --- prop --- stat
```

**Default level for a new test: integration through a front door.** Go lower only when the rule is pure logic
with many inputs (then a property or a table), and higher only when the requirement is about the deployed
system (then a system test outside the PR suite). One system test runs in the PR suite on purpose: the clean
install of the plugin (`specs/features/clean-install.feature`), which installs the plugin's packages from npm into a
copy of `plugin/` and so needs the npm registry or a warm npm cache (ADR 0021). Elsewhere `@system` marks a scenario
run by hand and excluded from the suite.

## Choose tests by risk, not by code

Every card's test plan starts from its risks, not its files. For each risk class below, the listed test is
**required** when a change touches that class, and other tests are optional and must pass
four questions:

1. Could a type, a schema or a lint catch it? Then no runtime test.
2. Is it at the lowest, fastest level that proves the requirement?
3. Does it check what an outside observer sees (response, output, log line, stored data), not internals or a
   mock of the thing that carries the risk?
4. Is it already covered by a scenario, a property or a table? Then extend that one.

| Risk class           | What going wrong looks like                                                 | Required proof                                                                                                                  | Level                    | Serves         |
| -------------------- | --------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- | ------------------------ | -------------- |
| **S1 Isolation**     | one user reads or changes another's account, access request or tokens      | each account and token operation tried with another user's token, and refused. The cross-tenant matrix over design data is superseded: the server holds none (ADR 0009) | integration              | Q4             |
| **S2 Authentication** | a missing, expired, revoked, replayed or wrong-audience token gets through | the token matrix: each bad token on every front door refused with 401/403 and no tool code run                                  | integration              | Q5, A-stories  |
| **S3 Input**         | hostile input crashes, hangs or leaks (huge bodies, odd colours, injection)  | schema refusal tests per tool kind; body-size limit; API fuzzing from the OpenAPI document (Schemathesis, nightly)                | integration, system      | Q10, Q4        |
| **S4 Leakage**       | secrets, tokens or user content reach logs, errors or traces                 | the log-shape test (allowlisted fields only) and the error-body test (reference id, no stack, no input echo)                     | integration              | Q10            |
| **S5 Supply chain**  | an unpinned action, a secret or a vulnerable dependency merges               | pinned-action lint, workflow lint (`npm run lint:workflows`), secretlint, full-history scan before going public (`npm run scan:history`), private-data scan, `npm audit` / dependency review, image scan in the deploy pipeline; the plugin check refuses a plugin script that imports anything but a `node:` built-in or a relative file | static, CI               | Q6             |
| **U1 User scenario** | a user-visible behaviour on the story map breaks                             | the card's Gherkin scenario, run through REST **and** MCP where both exist                                                       | acceptance               | the story id   |
| **U2 Parity**        | REST, MCP and the web disagree about a tool                                  | the front-door parity test: same input, same output, generated from the registry                                                | integration              | Q9             |
| **C1 Contract**      | a tool's schema or output changes without anyone deciding to                 | pinned outputs per tool (seeded, deterministic) and a schema snapshot; a change needs the card to say so. For the plugin: `npm run plugin:check`, and `claude plugin validate` by hand at review (CI has no Claude Code) | integration              | Q9             |
| **M1 Correctness**   | colour math is wrong for some inputs                                         | properties over generated inputs (see below) plus a table of published reference values                                         | unit/property            | the tool story |
| **O1 Operability**   | an operator can't find or recover from a failure                             | reference id on every error; health check; spend-cap and rollback paths each have a test at the lowest level that can show it   | integration, system      | Q7, Q8, Q10    |
| **P1 Performance**   | latency or cost regresses                                                    | k6 budgets in the lab (small on PRs, full nightly); a micro-benchmark only when a card names a hot path                         | system                   | Q1, Q3         |
| **E1 Agent quality** | Claude does worse design work with the tools after a change                  | agent evals (Promptfoo) and the retrieval eval, with confidence intervals; budget-capped. The design-package eval compares the plugin with plain Claude; each paid run needs the owner's yes, and `claude plugin eval` is a candidate runner | system (nightly, on skill changes) | Q12, Q13 |

**Properties worth stating for the engine** (each is one fast-check test that runs a few hundred cases):
contrast is symmetric in its pair and lies in [1, 21]; a fix, when reachable, reaches its floor and keeps the
hue; ramp lightness is monotonic across stops and every stop is in gamut; a type scale is strictly increasing;
any colour the resolver accepts survives a round trip to hex within one unit.

### Vendored code is tested like our own

The ThemeWorks engine in `packages/engine/vendor/` was written by Claude too. Copying it in doesn't make it
trustworthy: on day one, type-checking it and writing property tests found three real bugs, one of which
reported black on white as 1:1 (`vendor/PATCHES.md`). ThemeWorks has its own tests for most of these files,
and they missed those bugs. So once code is copied in, it is Swash's code for testing purposes, even though
fixes still go through numbered patches:

- **Every vendored behaviour a registered tool can reach** has the same required proofs as our own code: the M1
  properties and a table of published reference values (WCAG 2 ratios, APCA reference values, colour
  conversions checked against culori). Test through the tool's `run` where that shows the behaviour; test the
  vendored module directly (in `packages/engine/test/vendor/`) where the wrapper hides a branch, such as the
  fix search's direction or gamut mapping.
- **Test the inputs the tool accepts, not the ones the vendored code was written for.** All three day-one bugs
  were the vendored code assuming hex while our schemas accept any CSS colour. Each tool's property tests
  generate every colour format its schema allows.
- **Upstream tests are candidates, not proof.** When code is vendored, its ThemeWorks tests come along as
  scratch tests: keep the ones that pass the four questions and can be shown to fail; delete the rest.
- **Coverage of vendored code is reported per file.** Vendored lines no tool can reach are listed in
  `vendor/README.md` and left untested until a tool reaches them (or removed from the closure), so testing
  effort goes where users can hit it.
- **Mutation testing includes the vendored code that tools reach**, so we learn whether our tests would catch
  the next bug in it.
- **Re-vendoring** (a new ThemeWorks commit) re-runs all of the above, and each patch's regression test proves
  the patch is still needed or that upstream fixed it.

### What we deliberately don't test

- **Vendored code no tool can reach** (listed, as above), until a tool reaches it.
- **Framework behaviour** (Hono routing, the MCP SDK's framing, zod itself).
- **Private helpers**, one-line mappings, getters and log formatting beyond the field allowlist.
- **Anything a type, a schema or a dependency rule already rejects.**
- **Third-party services live.** Google sign-in and the Claude API are faked at our adapter, and the adapter
  has a small contract test against recorded responses.

## Test doubles

Real beats fake beats mock. Use the real part when it runs in memory (the registry, the BM25 index, the engine).
Use a disposable real part when it doesn't (the Firestore emulator, a local OAuth issuer with test keys). Mock
only what we don't own, at our own adapter, never the thing that carries the risk under test.

## Regression tests

Every escaped defect gets a failing test **before** the fix, at the lowest level that reproduces it, named for
the behaviour (not the ticket) and tagged with the card id that fixed it (`@regression @fix-<card-id>` in a
scenario, or a `// regression: <card-id>` line above a unit test). A regression test is frozen like an accepted
scenario. If the same class of bug escapes twice, the fix is a generated test or a static rule for the whole
class, not one more example.

## Budgets: fast enough that nobody skips it

| Stage                 | Runs                                                                                     | Budget                 |
| --------------------- | ---------------------------------------------------------------------------------------- | ---------------------- |
| Pre-commit            | secretlint and the private-data scan on staged files                                     | under 5 s              |
| Commit message        | conventional-commit header check and the private-data scan                               | under 1 s              |
| Pre-push              | the private-data scan over every commit being pushed, diffs and messages                 | under 10 s             |
| `npm run check` / PR  | static (with the plugin check and the originality check), unit and property, integration, acceptance | under 60 s locally; any single test over 500 ms is moved or justified on its card |
| Merge to `main`       | the PR set plus: built-container smoke, small k6 run in the lab, dependency review        | under 10 min in CI     |
| Nightly               | agent and retrieval evals (budget-capped), full k6, Schemathesis, ZAP baseline, mutation testing of the engine and auth | under 60 min; eval spend under its cap |
| Game day (per slice)  | chaos: kill an instance, break a release on the canary, exhaust the spend cap in staging | planned, written up    |

Integration tests stay fast because the app is built in-process (`createApp(...).request(...)`) and the
emulators start once per run. Property tests run a few hundred cases on the PR path and many more nightly.

## Measuring whether the suite is any good

- **Requirement coverage, not line coverage.** Every story and quality id in scope for the slice has at least
  one test that names it (the scenario tags). The board check already refuses feature files no test loads;
  the iteration's V table lists the proof per level.
- **Mutation score as the honesty check.** Stryker runs nightly on `packages/engine/src` and the auth code. A
  surviving mutant in risky code is a missing assertion; a test that kills no mutants is a candidate to
  delete. This replaces a line-coverage target, which rewards tests that run code without checking it.
- **Line coverage is reported, never gated.** Use it to find risky code nobody exercises.
- **Flaky tests are bugs.** A flaky test is quarantined (moved to a `quarantine` tag that runs but doesn't
  gate) for at most a week, with a card. It is fixed or deleted, never left.
- **Suite health at iteration close:** wall time, slowest ten tests, mutation score trend, tests deleted and
  added. A growing suite with a flat mutation score means tests for the sake of tests.

## Where this lives in the workflow

- **Refining a card:** the test plan names the risk classes the change
  touches and the required proof for each, before any code.
- **Building:** red first, from that plan.
- **Reviewing:** check the required proofs exist and can fail, and that
  nothing was added that fails the four questions.
- **Iteration close:** suite health and the mutation trend go into the retrospective.
