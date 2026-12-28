# 0009: Swash and Prism are one product: a local half and a thin hosted half

**Status:** accepted, 2026-12-09 (owner decision in chat); its placement rule is superseded by [0015](0015-local-first-modular-monolith.md)

## Context
Prism is a local design tool (checks, skills, a `design/` folder in the user's repo) with a growing corpus of UX
patterns and aesthetics. Swash began as a hosted service with server-side kits, exports, a GitHub App and
server-side agents. That design would hold user data, pay for model calls, and rebuild work Claude already
does well in the user's repo with a runbook. It risked exhausting the cloud free tier and adding maintenance and
security liability.

## Decision
- **One product.** The Swash plugin ships Prism's local engine: checks of code and rendered pages, the
  `design/` folder model, and the staged skills. The hosted Swash server adds the pattern library, the
  deterministic generators, and the design surfaces inside Claude (MCP Apps).
- **Placement rule:** the server holds no user design content and makes no model calls. Anything that reads
  the user's files runs locally. Kits, briefs, recipes and decisions live in the user's repo. Claude hands off
  through the user's own git and tools; the server never writes to a user's GitHub or Figma.
- **First persona:** a developer or small team without a designer. **R1 scope:** UI plus slides and media.
- **The faceted pattern library** (domain, product archetype, navigation, flows, components, aesthetic,
  medium) is the differentiator. It is a hypothesis until a spike shows it beats Claude
  alone and Claude with plain documents in a blind comparison.

## Consequences
- The server's data is accounts, approvals and rate limits only. Tenant-isolation risk for design data
  disappears, and deleting an account deletes one record.
- No server-side model gateway, agent framework or durable agent runs in production. Agents and orchestration
  run on the user's Claude through skills and plugin subagents. Model spend is limited to capped CI evals.
- The draft 2 cards for server-side kits, export jobs and the cross-tenant suite are superseded. The board is
  re-cut against story map draft 3.
- The tool radar, C4 views, deployment view and trust boundaries need revising to match (a follow-up, not
  this record).
- **Revisit if** users need to share kits across repos or teams. That would bring server-side storage and a
  data decision record.
