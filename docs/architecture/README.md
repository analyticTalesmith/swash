# Architecture

Swash's architecture as a set of views, each answering one stakeholder's question. Diagrams are Mermaid in
Markdown, so they render on GitHub and change in the same pull request as the code
([ADR 0006](../adr/0006-diagrams-as-code-c4-and-uml.md)). The owner owns this folder: Claude proposes changes and
writes them after a yes, recorded on the card.

## Views

Organised by Kruchten's 4+1 views, with C4 for the structural zoom levels.

| View (4+1) | Question it answers | Document | Notation |
| --- | --- | --- | --- |
| Scenarios (+1) | What must the system do, and how well? | [story map](../../specs/story-map.md) (stories, Q1-Q14), [features](../../specs/features/) | Gherkin, quality-attribute scenarios |
| Logical | What are the parts and the domain? | [C4 levels 1-3](c4.md), [domain model](domain-model.md), [context map](../../specs/domain/context-map.md) | C4, UML class diagrams with DDD stereotypes |
| Process | What happens at run time, in what order? | [sequences](sequences.md), [state machines and activities](state-machines.md) | UML sequence, state machine and activity diagrams |
| Development | How is the code organised, and what may depend on what? | [modules](modules.md), [C4 level 4](c4.md#level-4-code-the-tool-registry) | UML package and class diagrams |
| Physical | Where does it run, and with what limits? | [deployment](deployment.md) | C4 deployment, pipeline flow |
| Cross-cutting: security | Where are the trust boundaries, and what threatens each crossing? | [trust boundaries](trust-boundaries.md) | DFD with trust boundaries, STRIDE, OWASP LLM risks |
| Cross-cutting: quality | How do we know it works? | [test strategy](../testing/strategy.md) | risk classes, test stages |
| Cross-cutting: technology | Which tools, and why not the others? | [tool radar](tool-radar.md) | Adopt / Trial / Assess / Hold |
| Decisions | Why is it this way? | [decision records](../adr/) | Nygard-style ADRs |

## Notation rules

- **C4:** every box says what it is (person, container, component), its technology, and its responsibility in
  a few words. Every arrow says what flows and how. Each diagram has a "What to notice" list.
- **UML:** class diagrams use DDD stereotypes (`<<aggregate root>>`, `<<entity>>`, `<<value object>>`,
  `<<domain event>>`, `<<repository>>`); sequence diagrams are numbered and show `alt` for each failure path a
  test covers; every lifecycle with more than two states gets a state machine.
- **Status line** on every document: draft number and date. Mark planned parts as planned; never draw
  something as built that isn't.
- **One diagram, one question.** Split a diagram that needs more than about 12 boxes.
- **Words come from the glossary.** A new term goes into the glossary first.

## When a change must update a view

| The change... | Update |
| --- | --- |
| adds or removes a container, data store or external system | C4 level 1 or 2, deployment, trust boundaries |
| adds a data flow across a trust boundary | trust boundaries (a STRIDE row with its proof) |
| adds a lifecycle state or transition | state machines, and a test per transition |
| changes the order of a request's steps | sequences, the request activity |
| adds a package, or an import across packages | modules (and the dependency rules) |
| adds an aggregate, entity or domain event | domain model, glossary |
| adopts or drops a tool | tool radar, and a decision record if it's structural |
| makes a structural decision | a decision record |
