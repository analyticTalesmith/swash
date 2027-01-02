# Behaviour: state machines and activities

Status: draft 3, 2026-12-31 (everything of the hosted service that is not built is marked planned); draft 2 2026-12-10 for ADRs 0009 to 0012, draft 1 2026-12-09. UML state machines for
everything in Swash that has a lifecycle, and activity diagrams for the two flows whose order is the design.
Draft 2 marks the export job superseded ([ADR 0009](../adr/0009-swash-and-prism-are-one-product.md)). The done
gate it added was rejected by the owner 2026-12-11: evals found a clear definition of done and small tasks enough. **Each transition of a built part is a test:** a scenario per allowed
transition, and a refusal test for each forbidden one that a caller could attempt (for example, approving a
revoked user).

## User and access (planned, R2: Access context)

Nothing here is built. There are no users yet: the hosted API's sign-in mode refuses every request.

```mermaid
stateDiagram-v2
    [*] --> Requested: signs in with Google<br/>(access request created)
    Requested --> Approved: admin approves
    Requested --> Declined: admin declines
    Declined --> Requested: asks again after the cool-off
    Approved --> Revoked: admin revokes<br/>(token version bumped)
    Revoked --> Approved: admin re-approves
    Approved --> [*]: account deleted
    Declined --> [*]: account deleted
    Revoked --> [*]: account deleted

    note right of Approved
        Only this state can be issued tokens
        or call tools.
    end note
```

Forbidden, with refusal tests: any token issued outside `Approved`; a `Revoked` user's old token accepted; a
non-admin moving any user.

## Access token (planned, R2: per grant)

Nothing here is built. No tokens are issued or accepted yet.

```mermaid
stateDiagram-v2
    [*] --> Issued: token endpoint (PKCE verified)
    Issued --> Accepted: valid proof, version current
    Accepted --> Accepted: each call with a fresh DPoP proof
    Issued --> Expired: lifetime passes
    Accepted --> Expired: lifetime passes
    Accepted --> Rejected: user revoked (version stale)
    Accepted --> Rejected: proof jti replayed,<br/>wrong key, method or URL
    Expired --> [*]
    Rejected --> [*]
```

## Export job (superseded by ADR 0009)

The export job's lifecycle (queued, running, retrying, dead-lettered, succeeded, expired) is gone with the export
queue and worker. Kits live in the user's repo and Claude exports tokens locally from generator output, so the
server has no job to track.

## Release of the hosted service (planned, MVP1: Operations)

None of these stages exist yet. There is a `Dockerfile` for the API, but no pipeline builds, deploys or releases
it. The local plugin doesn't go through these stages: it is released as source
([ADR 0021](../adr/0021-the-first-release-is-the-local-plugin.md)).

```mermaid
stateDiagram-v2
    [*] --> Built: CI passes, image pushed by digest
    Built --> Canary: deployed at 0%, tagged
    Canary --> Baking: smoke passes, traffic shifted
    Canary --> RolledBack: smoke fails
    Baking --> Live: bake time passes within SLO
    Baking --> RolledBack: error rate or p95 breaches
    Live --> Superseded: next release goes live
    RolledBack --> [*]
    Superseded --> [*]
```

## Service mode (planned, MVP1: cost guardrails, ADR 0005)

Nothing here runs. The budget and its alerts are written in `infra/terraform/budget.tf`, but nothing listens to
them yet, and the API has no paused mode.

```mermaid
stateDiagram-v2
    [*] --> Normal
    Normal --> Warned: budget alert at 50%
    Warned --> Warned: alert at 90% (admin notified)
    Warned --> Paused: alert at 100%<br/>(spend-cap handler)
    Normal --> Paused: alert at 100%
    Paused --> Normal: admin resumes after<br/>raising budget or new month
    Warned --> Normal: new billing month

    note right of Paused
        Tools refuse with 503 and a reference id.
        /healthz still answers. Nothing is billed.
    end note
```

## Card (the board's own lifecycle)

The process is a state machine too; the private repo's board check enforces its guards.

```mermaid
stateDiagram-v2
    [*] --> Icebox: idea with revisit_if
    [*] --> Backlog: triaged and ranked
    Icebox --> Backlog: revisit condition met
    Backlog --> Ready: owner approves spec<br/>[sizes, scenarios, test plan]
    Ready --> InProgress: session starts<br/>[WIP under 2, dependencies done]
    InProgress --> Review: tests green, evidence in Log<br/>[WIP under 2]
    Review --> InProgress: changes requested
    Review --> Done: owner accepts
    Done --> [*]
```

## Activity: the gate loop (evaluator-optimizer across the trust boundary)

Swash's core idea: Claude generates, Swash's deterministic gates judge, Claude fixes. The loop runs in the
client; Swash only answers each call.

```mermaid
flowchart TB
    start([Developer asks Claude for a palette]) --> gen[Claude calls a generator tool]
    gen --> check[Claude calls the contrast gate on every pair]
    check --> pass{All pairs reach<br/>their floor?}
    pass -->|yes| done([Claude presents the palette<br/>with the gate results])
    pass -->|no| fixable{Gate offers a<br/>reachable fix?}
    fixable -->|yes| apply[Claude applies the fix] --> check
    fixable -->|no| explain([Claude explains the conflict<br/>and asks the designer])
```

## Activity: one request through the Tools API (partly built)

Solid boxes are built; the dashed ones, for the pause and the rate limit, are planned. Sign-in is not built
either: in its sign-in mode the API answers every tool request with 401, and only the local development mode lets
one through.

```mermaid
flowchart TB
    r([Request arrives]) --> t[Start or continue trace]
    t --> mode{Service paused?}
    mode -->|yes| p503([503 + ref])
    mode -->|no| size{Body over 64 KB?}
    size -->|yes| p413([413 + ref])
    size -->|no| auth{Token, proof and<br/>approval valid?}
    auth -->|no| p401([401 or 403 + ref])
    auth -->|yes| rate{Under the rate limit<br/>for user and client?}
    rate -->|no| p429([429 + Retry-After + ref])
    rate -->|yes| valid{Input matches<br/>the tool schema?}
    valid -->|no| p400([400 + issues + ref])
    valid -->|yes| run[Run the tool] --> ok([200 + result + ref])
    run -.->|unexpected error| p500([500 + ref, details only in logs])

    classDef planned stroke-dasharray: 5 5
    class mode,p503,rate,p429 planned
```
