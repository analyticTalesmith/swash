# Dynamic views (UML sequence diagrams)

Status: draft 2, revised 2026-12-10 for ADRs 0009 to 0012 (draft 1, 2026-12-09). Each diagram is one scenario
through the containers in the [C4 model](c4.md), or through the Swash plugin on the user's machine. Planned steps
are marked; built ones match the code.

Draft 2: the server holds no user design content
([ADR 0009](../adr/0009-swash-and-prism-are-one-product.md)), so the kit export flow (section 4) is superseded.
The done gate that section 7 drew was rejected by the owner 2026-12-11: evals found a clear definition of done and small tasks enough.

## 1. A traced tool call over MCP (built, with auth stubbed)

The path every tool call takes. The order of the middleware is the design: trace first so even refusals carry a
reference id; authentication before any tool code; the tenant only from the token.

```mermaid
sequenceDiagram
    autonumber
    actor Agent as Agent (in Claude client)
    participant API as Tools API
    participant Trace as Tracing middleware
    participant Auth as Auth middleware
    participant MCP as MCP handler (per request)
    participant Reg as Tool registry
    participant Tool as Tool.run

    Agent->>API: POST /mcp tools/call {name, arguments}<br/>Authorization, DPoP proof, traceparent
    API->>Trace: start or continue trace
    Trace-->>API: trace id (= reference id)
    API->>Auth: authenticate(request)
    alt token missing, invalid, revoked or replayed
        Auth-->>API: 401 / 403
        API-->>Agent: error + x-request-id (no tool code ran)
    else verified
        Auth-->>API: Principal {user, tenant, client, scopes}
        API->>MCP: new server for this request
        MCP->>Reg: lookup(name)
        Reg-->>MCP: ToolDefinition
        MCP->>MCP: validate arguments (zod)
        alt invalid arguments
            MCP-->>Agent: tool error, schema issues
        else valid
            MCP->>Tool: run(input)
            Tool-->>MCP: result
            MCP-->>Agent: result + x-request-id
        end
    end
    API->>Trace: log request line (allowlisted fields only)
```

## 2. Connect Claude: OAuth 2.1 with PKCE, CIMD and DPoP (planned, MVP2)

```mermaid
sequenceDiagram
    autonumber
    actor User
    participant Client as Claude client
    participant API as Tools API
    participant AS as Authorization server
    participant Google as Google sign-in
    participant FS as Firestore

    Client->>API: POST /mcp (no token)
    API-->>Client: 401 + WWW-Authenticate: resource_metadata URL
    Client->>API: GET /.well-known/oauth-protected-resource
    API-->>Client: authorization server URL
    Client->>AS: GET /.well-known/oauth-authorization-server
    AS-->>Client: endpoints, PKCE S256, DPoP algs, CIMD supported
    Client->>AS: GET /authorize?client_id=CIMD-URL&code_challenge&redirect_uri
    AS->>Client: fetch client_id URL (CIMD document)
    Note over AS: validate document, redirect_uri must match it
    AS->>User: redirect to Google
    User->>Google: sign in
    Google-->>AS: ID token (OIDC)
    AS->>FS: is this user approved?
    alt not approved
        AS-->>User: "Request access" page (creates an access request)
    else approved
        AS-->>Client: redirect with authorization code
        Client->>AS: POST /token code + code_verifier + DPoP proof
        AS->>AS: verify PKCE, bind token to DPoP key
        AS-->>Client: access token (short-lived, DPoP-bound) + refresh token
        Client->>API: POST /mcp with token + fresh DPoP proof
        API->>API: verify signature, audience, expiry,<br/>token version, proof (method, URL, jti unseen)
        API-->>Client: tool result
    end
```

## 3. Access request and approval (planned, MVP2)

```mermaid
sequenceDiagram
    autonumber
    actor Prospect as Prospective user
    actor Admin
    participant Web as Web front end
    participant AS as Authorization server
    participant FS as Firestore

    Prospect->>Web: sign in with Google
    Web->>AS: sign-in
    AS->>FS: create user (status requested) + access request
    AS-->>Web: "You're on the list"
    Admin->>Web: open approval queue
    Web->>FS: list requested users (admin scope)
    Admin->>Web: approve
    Web->>AS: approve(userId)
    AS->>FS: status approved, decidedBy, decidedAt (one transaction)
    AS-->>Admin: done (audit line logged)
    Note over Prospect: next sign-in issues tokens
```

## 4. Export a kit (superseded by ADR 0009)

The async export through Cloud Tasks, an export worker and Cloud Storage bundles is superseded. Kits live in the
user's repo, and Claude exports tokens locally from generator output, so there is no server-side job to sequence.
The number is kept so links to sections 5 and 6 stay stable.

## 5. A user reports an error with its reference id (MVP1)

```mermaid
sequenceDiagram
    autonumber
    actor User
    actor Operator
    participant API as Tools API
    participant Logs as Cloud Logging

    User->>API: request
    API-->>User: 500 {error, ref: trace-id}
    API->>Logs: ERROR line with trace id (no content)
    User->>Operator: "it failed, ref abc123"
    Operator->>Logs: query trace = abc123
    Logs-->>Operator: the request line, the failing span, the version
```

## 6. Merge to main: canary, smoke test, promote or roll back (planned, MVP1)

```mermaid
sequenceDiagram
    autonumber
    actor Dev as Session / owner
    participant GH as GitHub Actions
    participant AR as Artifact Registry
    participant CR as Cloud Run
    participant Smoke as Smoke tests

    Dev->>GH: merge to main
    GH->>GH: npm run check, build, Trivy scan, SBOM
    GH->>AR: push image (by digest, with provenance)
    GH->>CR: deploy new revision, 0% traffic, tagged canary
    GH->>Smoke: run against the canary URL
    alt smoke passes
        GH->>CR: shift traffic 10% then 100%
        GH->>GH: watch error rate and p95 for the bake time
    else smoke fails, or error budget burns during bake
        GH->>CR: route 100% back to the previous revision
        GH-->>Dev: failed deploy, with the reference ids
    end
```
