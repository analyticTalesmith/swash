# 0004: Stateless server; the tenant comes only from the token

**Status:** accepted, 2026-12-08; the saved-kits and tenant-store parts are superseded by [ADR 0009](0009-swash-and-prism-are-one-product.md) (the server stores no design data). The stateless server and the tenant coming only from the token still hold.

## Context
MCP's 2026-07-28 revision removes protocol sessions, so any instance can answer any request. Saved kits will
belong to tenants, and an agent writes the tool arguments, so the arguments can be influenced by prompt
injection.

## Decision
- A fresh MCP server object per request (`createMcpHandler`). No in-memory state between requests.
- Identity (user, tenant, client, scopes) comes only from the verified token, set by auth middleware before
  any tool code runs. Tool arguments never carry a tenant ID.
- Until token verification is wired, the service refuses every request except `/healthz` (fail closed).
  A `dev-open` mode exists for local development and refuses to start in production.

## Consequences
- Cloud Run can scale out and in freely; there is no sticky routing.
- Stored data will be reached only through a tenant-scoped store (`store.forTenant(principal.tenantId)`), with
  a cross-tenant test suite generated from the tool registry.
