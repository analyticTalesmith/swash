# Domain model (UML class diagrams)

Status: draft 3, 2026-12-12, revised 2026-12-13 for ADR 0016 (`Reasons` in the design folder) and for iteration I04 (a tool's `runs`; the Plugin section redrawn as the
design folder the local tools read and write). Draft 2 2026-12-09, revised 2026-12-10 for ADRs 0009 to 0012
(Kits and Export superseded; Plugin and the sources register added). The words are the [glossary](../../specs/domain/glossary.md)'s; the contexts are
the [context map](../../specs/domain/context-map.md)'s. One diagram per bounded context, because a single
diagram across contexts invites the coupling the context map forbids.

Stereotypes follow domain-driven design: `<<aggregate root>>` (the only entry point for changes, and the
consistency boundary), `<<entity>>` (has identity), `<<value object>>` (defined by its values, immutable),
`<<domain event>>` (something that happened, named in the past tense). A reference across aggregates is an id,
never an object.

## Design tools

Stateless: nothing here is stored. A tool that runs `anywhere` is a pure function from a validated input to a
result; a `local` tool also gets the project folder from the local server, and reads or writes the design
folder (see Plugin) ([ADR 0015](../adr/0015-local-first-modular-monolith.md)).

```mermaid
classDiagram
    class Tool {
        <<interface>>
        id
        kind
        runs: anywhere | local
        input schema
        run(input) Result
        run(input, root) Result, local only
    }
    class Generator {
        <<interface>>
    }
    class Verifier {
        <<interface>>
    }
    class Colour {
        <<value object>>
        l, c, h (OKLCH)
        alpha
        toHex()
    }
    class Ramp {
        <<value object>>
        stops: 50..950
    }
    class Pair {
        <<value object>>
        foreground: Colour
        background: Colour
    }
    class Floor {
        <<value object>>
        method: WCAG 2 | APCA
        minimum
    }
    class Gate {
        floor: Floor
        check(pair) Finding?
    }
    class Finding {
        <<value object>>
        rule
        measured
        floor
        fix: Fix?
    }
    class Fix {
        <<value object>>
        colour: Colour
        reachable: boolean
    }
    class TypeScale {
        <<value object>>
        base
        ratio
        steps
    }
    class Token {
        <<value object>>
        path: color.primary.500
        value
    }
    Tool <|-- Generator
    Tool <|-- Verifier
    Generator ..> Ramp : makes
    Generator ..> TypeScale : makes
    Generator ..> Token : makes
    Verifier ..> Gate : applies
    Ramp "1" *-- "11" Colour
    Pair "1" *-- "2" Colour
    Gate ..> Finding : fires
    Finding o-- "0..1" Fix
```

## Access

Owns who may call the service. The `Principal` is the only thing other contexts ever see.

```mermaid
classDiagram
    class User {
        <<aggregate root>>
        userId
        googleSubject
        email
        status
        tokenVersion
        approve(by)
        decline(by)
        revoke(by)
    }
    class AccessRequest {
        <<entity>>
        requestedAt
        note
        decidedAt
        decidedBy
    }
    class Client {
        <<aggregate root>>
        clientId (CIMD URL)
        name
        redirectUris
        fetchedAt
    }
    class Grant {
        <<entity>>
        userId
        clientId
        scopes
        refreshFamily
        dpopKeyThumbprint?
    }
    class Principal {
        <<value object>>
        userId
        tenantId
        clientId
        scopes
    }
    class UserApproved {
        <<domain event>>
    }
    class UserRevoked {
        <<domain event>>
    }
    User "1" *-- "0..1" AccessRequest
    Grant --> User : userId
    Grant --> Client : clientId
    User ..> UserApproved : raises
    User ..> UserRevoked : raises
    Grant ..> Principal : verified token yields
```

**Invariants:**
- Only an `approved` user can be issued a grant; `revoke` raises the token version, so every outstanding token
  fails its next check.
- `tenantId` comes from the user, never from a request. One user is one tenant until sharing exists (R2).
- The server stores only accounts and access data (ADR 0009): the aggregates above, DPoP replay records and
  rate-limit counters. Where replay records live is open; which context owns the
  rate-limit counters is open too.

## Kits and Export (superseded)

Superseded by [ADR 0009](../adr/0009-swash-and-prism-are-one-product.md). The server holds no user design
content, so there is no `Kit` aggregate, `KitVersion`, `TenantStore` or `ExportJob` on the server. Kits, briefs,
recipes and decisions live in the user's repo, and Claude exports tokens locally from generator output. The
earlier diagram is in this file's history. **Revisit if** users need to share kits across repos or teams (ADR
0009).

## Design knowledge

```mermaid
classDiagram
    class Corpus {
        <<aggregate root>>
        version
        entries
    }
    class Entry {
        <<entity>>
        id
        kind: aesthetic | sector | register | lens | medium | ux
        title
        summary
        tags
        body
    }
    class Passage {
        <<value object>>
        id: entryId#requirement or heading slug
        heading
        text
    }
    class SearchIndex {
        BM25 over entries, then over their passages
        search(query, k) SearchResult[]
    }
    class SearchResult {
        <<value object>>
        entry: id, kind, name, summary
        score
        passage: the best-matching Passage
        sources: id, title, url
        unsourced
    }
    Corpus "1" *-- "*" Entry
    Entry "1" *-- "1..*" Passage
    SearchIndex ..> Corpus : built from, at deploy
    SearchIndex ..> SearchResult : returns
```

Entries are ranked as a whole, so recall@5 is measured per entry; the passage index only chooses which
requirement or section each hit shows.

The corpus is read-only at run time and versioned with the release, so a search result can always be traced to
the corpus version that produced it.

**Sources register** ([ADR 0012](../adr/0012-library-content-is-original-synthesis.md)): per entry, the sources it drew on (link, licence, date read, what each informed),
in `packages/knowledge/sources/`. The curator maintains it. Search and `knowledge-get` return only each source's
id, title and URL, so an agent can say where a rule came from; the licence, the date read, what each source
informed and any of the source's text never leave the server.

```mermaid
classDiagram
    class Entry {
        <<entity>>
        id
    }
    class SourcesRecord {
        <<entity>>
        entryId
        sources: Source[]
    }
    class Source {
        <<value object>>
        id
        url
        licence: quote | facts only
        dateRead
        informed
    }
    SourcesRecord --> Entry : entryId
    SourcesRecord "1" *-- "2..*" Source
```

**Invariants:**
- Every entry is a synthesis of at least two independent sources, in our own words and structure.
- A source registered as facts only is never quoted. A quote from a source that allows it stays under 15 words,
  in quotation marks, with attribution.
- The entry kinds and fields above are today's corpus. The library's kinds and field names are open, settled
  by a spike on composing facets (ADR 0010, ADR 0012).

## Plugin

Lives in the user's repo and the user's Claude, never on the server
([ADR 0011](../adr/0011-the-plugin-lives-in-this-repo.md)). Swash stores none of it: these are the files in the
user's `design/` folder, written by the plugin's skills and the local tools, and read by the design module
(`@swash/design`, [ADR 0015](../adr/0015-local-first-modular-monolith.md)). The words are the glossary's
"Plugin" and "The design folder"; the file formats are the design module's and the design package's.

```mermaid
classDiagram
    class DesignFolder {
        <<aggregate root>>
        settings: swash.json
        validate() problems
    }
    class Brief {
        <<entity>>
        brand/brief.md
    }
    class DesignPackage {
        <<entity>>
        product, stories,
        coverage, done
    }
    class Story {
        <<entity>>
        id (S-B2)
        title
    }
    class AcceptanceCriterion {
        <<entity>>
        id (S-C2.3)
        observable result
        pattern citations
    }
    class TokenFile {
        <<entity>>
        tokens/ (DTCG)
        main theme, extra themes
    }
    class DecisionNote {
        <<entity>>
        decisions/
        reason type, options
    }
    class ComponentEntry {
        <<entity>>
        components/
        contracts/, flows/
    }
    class Reasons {
        <<entity>>
        reasons.md
        named defaults: rule, source, reason
    }
    class RuleLayerFile {
        <<entity>>
        rules/
        override or off
    }
    class FeedbackNote {
        <<entity>>
        feedback/
        inbox/ review notes
    }
    class Proposal {
        <<entity>>
        work/id/
        manifest, draft files
    }
    class PageControls {
        <<entity>>
        work/page/controls.json
        sliders, levels, combinations
    }
    class GeneratedFile {
        <<value object>>
        css/, board/
        header, page stamp
    }
    DesignFolder "1" *-- "0..1" Brief
    DesignFolder "1" *-- "0..1" DesignPackage
    DesignPackage "1" *-- "*" Story
    Story "1" *-- "1..*" AcceptanceCriterion
    DesignFolder "1" *-- "*" TokenFile
    DesignFolder "1" *-- "*" DecisionNote
    DesignFolder "1" *-- "*" ComponentEntry
    DesignFolder "1" *-- "0..1" Reasons
    DesignFolder "1" *-- "*" RuleLayerFile
    DesignFolder "1" *-- "*" FeedbackNote
    DesignFolder "1" *-- "*" Proposal
    DesignFolder "1" *-- "*" PageControls
    DesignFolder "1" *-- "*" GeneratedFile
    Proposal ..> DecisionNote : applying writes one
    TokenFile ..> GeneratedFile : projected into
```

Interface contracts (`contracts/`) and user flows (`flows/`) are drawn inside `ComponentEntry` to keep the
diagram to one question; each is its own file and format.

**Invariants:**
- A design folder needs a settings file (`design/swash.json`; `{}` is enough). It is validated as a whole
  before anything reads it: every problem is reported at once, named by file and field, and a folder with
  problems is not checked.
- A token's alias points at a token of the same type. An extra theme changes only tokens the main theme has,
  with the same types.
- A rule layer file may only tighten a floor rule; switching a rule off needs a reason, and only a style or
  guard rule can be off.
- Applying a proposal copies its files over `design/` in one step, with a decision note, and only if the result
  is still a valid design folder; the token files are then projected again.
- A generated file is recognised by its header, and a page by its stamp too. A hand-written file at a generated
  path stops the write, except a hand-written `DESIGN.md` at the repo root: it is the person's own, so the write
  skips it, says so, and goes on (ADR 0017).
- A page's sliders are data, never code: only listed properties and plain values, no two sliders setting the same
  thing on the same selector, and the value where a slider starts is always the page's own. The file belongs to a
  listed page and is refused whole when any of it is wrong.
- An artifact of the `video` medium holds a video plan, `design/work/<id>/plan.json`: the one home of its frames' order and times. It may
  exist before the page that draws its stills.
- A kept version names each moved slider, its place and a mark of the slider as it was. It is refused by the slider's name
  when that slider has changed or gone.
- Work in flight is not validated until its manifest names its stage, medium and canvas.
- Every story has at least one acceptance criterion, and criterion ids are unique in the package.
- The app's owner accepts the work in their own words; passing tests never declare it done (H.2). (A done gate
  on ending a build was rejected by the owner 2026-12-11: evals found a clear definition of done and small tasks enough.)
