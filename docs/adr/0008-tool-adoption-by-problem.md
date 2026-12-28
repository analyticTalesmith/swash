# 0008: Adopt tools only for a named problem; keep a radar of the rest

**Status:** accepted, 2026-12-10 (owner decision in chat)

## Context
Many current tools could plausibly fit Swash (evals, observability, gateways, proxies, policy engines, vector
search). Each one adds cost, attack surface and maintenance, and a tool with no job to do still carries all
three.

## Decision
A tool enters Swash only on a card that names the story or quality id it serves. Every tool reviewed is placed
on the [tool radar](../architecture/tool-radar.md) as adopt, trial, assess or hold, with the reason; a hold
names the condition that would change it. Trials state what would make the tool worth keeping.

## Consequences
- The radar documents judgement as well as skill: the holds (no orchestration framework, no vector database,
  no model gateway) follow from the architecture (the model runs in the user's client).
- Adding a tool means updating the radar and the views it appears in, in the same change.
