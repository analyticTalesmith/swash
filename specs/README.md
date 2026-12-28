# Specs

The left side of the V. Everything here is written **before** the code it describes, and each level names the
tests on the right side that prove it.

| Level (left side)                 | Lives in                                                                                   | Proven by (right side)                                                                     |
| --------------------------------- | ------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------ |
| Product: who it's for, MVP slices | [story-map.md](story-map.md), Part 1                                                       | Acceptance: the owner drives the finished slice; `@acceptance` scenarios                   |
| Behaviour (BDD)                   | [features/](features/): one `.feature` file per capability a user can name                 | Gherkin scenarios run by vitest-cucumber, at the level in their tag                        |
| System qualities                  | [story-map.md](story-map.md), Part 2 (Q1-Q14)                                              | Fitness functions: load, chaos, isolation and log-shape tests                              |
| Architecture and domain (DDD)     | [domain/](domain/), [docs/architecture/](../docs/architecture/), [docs/adr/](../docs/adr/) | Integration tests at the boundaries: front-door parity, tenant isolation, dependency rules |
| Change spec (SDD)                 | The **Spec** section of each card (kept in the private repo)                               | The card's scenarios, then the unit and property tests written red-first (TDD)             |

## Rules

- **The owner owns this folder.** Claude drafts and proposes; a change to the story map, the domain model or an
  accepted scenario needs the owner's yes in chat, noted in the card that made it.
- **One copy of each scenario.** Until a card is built its scenarios live in the card's Spec. On the card's branch
  they move into the feature file (replace a scenario of the same name; never keep two) and reach `main` when the
  card is accepted.
- **Use the domain's words.** Scenario steps, card titles, type names and test names use the terms in
  [domain/glossary.md](domain/glossary.md). A new term is added there first.
- **Tags:** every scenario has exactly one level tag (`@unit`, `@integration`, `@system`, `@acceptance`) and the
  story or quality IDs it serves (`@C1`, `@Q4`). Add `@security` where it applies.
