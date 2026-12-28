# 0001: One service, two modules, one tool registry

**Status:** accepted, 2026-12-08

## Context
The tools must be usable from a web page, over a REST API, and by an agent over MCP. Generators (colour,
type, contrast) and design knowledge (search over a document corpus) change for different reasons, but both
are small, stateless and fast.

## Options
1. Separate services for generators and knowledge.
2. One service with two modules (a modular monolith).
3. One service with everything mixed together.

## Decision
Option 2. Each tool is one `ToolDefinition` (id, description, Zod input schema, pure `run`). The REST routes,
the MCP endpoint and the web pages are all built from the same list, so a tool added once appears everywhere.

## Consequences
- One build, one deploy, one scaling policy. Cheap to run inside the free tier.
- REST and MCP can't drift: a test calls both front doors and requires identical results.
- A conformance test requires every tool to have an example input, so each new tool gets determinism and
  parity checks automatically.
- If the knowledge module later needs embeddings or more memory, it can be split out along the module
  boundary that already exists.
