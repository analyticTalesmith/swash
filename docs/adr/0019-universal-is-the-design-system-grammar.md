# 0019: Universal is the grammar of every design system Swash writes

**Status:** accepted, 2026-12-15 (owner, after ruling on the review, with a spike to run; drafted with the owner's
approval).

## Context

The owner asked for a complete design system: typography with prose styles (as the Tailwind typography plugin
gives), a grid and gutter system for pages and apps, and much of the CSS that was likely missing. Before
Swash, the owner wrote **Universal**, a grammar for constructing design systems: 117 short chapters on token
tiers, a naming formula, scale conventions, the Tailwind and shadcn mapping layers, theming, CSS layer order,
the surface and fill colour model, state overlays, accessibility floors, and about thirty modules (typography,
prose, spacing, radius, elevation, motion, opacity, z-index, focus, sizing, icons, browser shell, forms, tables,
density, user preferences, breakpoints, grid, content width, data visualisation, and others).

The comparison found:

- Swash writes one flat layer of tokens (`--{org}-{project}-{path}`, such as `color.ground`, `color.ink`,
  `space.1` to `space.12`, `text.xs` to `text.7xl`) with no reference, semantic or component tier.
- About twenty of Universal's modules are absent: prose, grid, gutters, content width, breakpoints, opacity,
  z-index, sizing and hit targets, icons, the browser shell, density, user preferences, state overlays, form and
  table tokens, and a base layer. Typography is a size scale only.
- ThemeWorks code already vendored in Swash covers some of them (typography roles and fluid sizes, spacing,
  radius, shadow, motion, focus ring) but nothing calls it.
- The shadcn map looks for `color.background`, `color.card` and the rest, which Swash's generator never writes,
  so for a generated kit most shadcn variables come out empty.

Every module added from here inherits whatever naming Swash uses. Only the owner's own spike repos hold kits
today, so this is the cheapest moment to change it.

## Options

- **Keep Swash's flat naming and add the missing modules to it.** Least work now. Every module would invent its
  own names, there is no place for a brand swap to happen (Universal's invariant 6), and the shadcn and Tailwind
  maps stay ad hoc.
- **Adopt a published system's names** (shadcn's variables, Tailwind's defaults, or Material's roles). Familiar
  to many, but each covers only part of the ground, none has tiers, and each ties the brand to one library.
- **Adopt Universal as the grammar,** with its tiers, formula, colour model, layer order and modules, keeping
  the parts where Swash is already ahead. One rule set the owner wrote and already uses, aesthetic-agnostic by
  design, with the mapping layers as the only place other naming appears.

## Decision

Every design system Swash writes follows Universal.

1. **Tiers and names.** Tokens sit in Universal's tiers: reference (`ref`, raw values, never used by
   components), semantic (`sem`, the roles components use), component (`comp`, only when one component needs a
   different value), and Tier 4 utilities (`@utility`, as a last resort, each with its reason). CSS variables
   follow Universal's formula, `--{project}-{tier}{-structuralPrefix}-{role}{-category}{-variant}{-emphasis}{-state}{-property}`.
   The DTCG files in `design/tokens/` hold the same tiers as their top-level groups (`ref`, `sem`, `comp`), so a
   token's path joined by hyphens is its CSS variable after the project prefix. Reference scales are numeric
   (`100` is the baseline); semantic and component scales are t-shirt sizes with `md` as the default.
2. **Colour.** Universal's surface and fill model (`surface-*` with `on-surface-*`, `fill-*` with `on-fill-*`)
   and explicit state tokens (decision 14) replace `ground`, `ink`, `primary` and `on-primary`. Every structural background
   has a paired foreground that meets the floor, as now.
3. **Invariants and floors.** Universal's seven system invariants and its accessibility floors are rules the
   checks enforce where they can (no raw values, no reference tokens in components, paired foregrounds, focus
   ring 3:1 on every surface, fill text 4.5:1, interactive boundary 3:1), and the skills state where they can't.
4. **CSS layers.** The `project` tool writes Universal's layer order: references in `:root` outside every layer;
   semantic and component tokens and theme overrides in `@layer base`; the Tailwind map as `@theme inline`; the
   base layer and browser shell in `@layer base`; Tier 4 utilities as `@utility`; prose and other nested
   patterns in `@layer components`.
5. **Mapping layers.** Tailwind and shadcn names appear only in the generated maps, which map from semantic and
   component tokens, never references, and follow Universal's rules for avoiding collisions with Tailwind's own
   utilities. The shadcn map is generated from the surface and fill roles, which fixes the empty-variables bug.
6. **Modules.** Swash adds Universal's modules as generated output, each from its chapter, typography and prose
   first, then layout (content width, breakpoints, grid and gutters), then the rest. A module extends the core
   grammar and never redefines it (invariant 7).
7. **Where Swash keeps its own way**, because it is already ahead or Universal's text needs a fix:
   - `design/` stays the one source and the CSS a projection, with staleness checks, the YAML maps and the
     DESIGN.md projection (ADR 0017);
   - themes keep the `prefers-color-scheme` fallback for a root with no `data-theme`, and the `dark:` variant
     follows the same switch;
   - breakpoint tokens are written as literal values inside media queries, because `var()` does not work in a
     media query;
   - only the brand's colours exist in Tailwind (its default palette is removed).
8. **Universal itself** comes into this repo as a living spec at `specs/universal/`, owner-owned like the rest of
   `specs/`, so cards, skills and the knowledge corpus can cite it by path and it can be corrected in one place.
   Its Obsidian bookkeeping fields (`last_used`, `use_count`) are dropped on the way in. The owner wrote it, so
   ADR 0012's originality rule for library content does not apply to it; skills and corpus entries still write
   in their own words and link to it rather than copying it.
9. **Universal is revised before Swash renames to it.** The owner (2026-12-15): some best practices should be strongly
   recommended unless the design system suggests otherwise, and Universal should gain in usefulness, robustness and
   scalability. A review against current practice (the DTCG format and its
   resolver for themes, today's CSS platform, Tailwind v4, WCAG 2.2) proposes revisions; the owner approves
   them, and the ones that change the core grammar land in `specs/universal/` before the rename is built. The owner's rulings on the review (2026-12-15) are decisions 10 to 14. Each best practice is written as a **named default** in the sense of ADR 0016: a system follows it
   unless it records a reason to depart, and the checks report a departure with no reason.

10. **No theme or aesthetic axes yet.** Universal's aesthetic axis engine (ten axes, five positions each) and the
    review's proposal to split themes into mode, brand, density and contrast axes are not adopted. The owner has found
    axes hard to work with, more a human idea of how to think about a design in advance. A spike tests whether axis positions change a generated design in a way
    that matters; the axes come in only if it shows they do. Light and dark stay as they are, as themes.
11. **DTCG 2025.10 is the file format,** with themes as its resolver's modifiers and a check that every theme
    resolves to the same semantic tokens. Swash keeps its own small resolver until a tool's support is confirmed.
12. **Sizes stay responsive and accessible within DTCG.** DTCG dimensions are `px` or `rem`, so:
    - type sizes, and spacing that should grow with the person's font setting, are `rem`, never `px`;
    - a value relative to its own text (a button's padding, an icon beside a label) is written in `em` in the
      generated CSS, from a token that records it as relative to the font size;
    - fluid values (`clamp()`), line lengths in `ch`, viewport units and percentages are stored as parameters
      under `$extensions` (for fluid type: the smallest and largest size in `rem` and the viewport range), and the
      CSS is generated from them. Fluid type always keeps a `rem` part, so text still scales with zoom and the
      person's font setting (WCAG 1.4.4), and a check proves it at 200%.
13. **One meaning per word.** Universal's naming formula gets a closed vocabulary: each word has one meaning and
    one segment (for example `subtle` is only an emphasis; `inset` is the sunken surface and `sunken` is not
    used), and the property suffix has a rule. A check refuses a token name outside the vocabulary.
14. **States are explicit, and how they are made is the system's choice.** Every interactive state is its own
    semantic token (`fill-primary-hover-color`, `fill-primary-active-color`, `fill-primary-disabled-color`),
    and every state pair meets the contrast floor. How a system derives them is a strategy it chooses and gives
    a reason for: an overlay mixed over the base colour, steps along the brand's ramp, or a different colour
    altogether (a blue button that turns yellow on hover). The overlay is one strategy, not the rule; Universal's
    invariant 4 is rewritten to say so. The owner's reason: mixing a colour for states is a shortcut that is not
    necessarily right for every design aesthetic and purpose.
15. **Also from the review, as recommended:** every CSS layer is named, reference tokens included, so a brand
    can be scoped to part of a page; a versioning and deprecation policy (`$deprecated` with a replacement,
    semantic versions) is written before the rename; structural constants (breakpoints, z-index) are an explicit
    exception to "no raw values at the semantic tier"; and the errors the review found in Universal are fixed.
    The review's other revisions go into each module's card as it is built.

## Consequences

- **Accepted cost: a breaking change to every generated name.** The generator, the brand kit and design-system
  skills, the token and component maps, DESIGN.md, the context tool, the on-system and drift checks, the board,
  the tune panel and the fixtures all move to the new names in one change before any
  new module. There is no migration tool: no user outside the owner holds a Swash kit, and the owner's spike
  kits are regenerated. A kit in the old shape is refused with a message that names this record.
- **Components in common libraries** wait for that change, so the MUI, Chakra, Mantine and daisyUI themes are
  written once, from the semantic tier.
- **Longer names.** `--acme-sem-on-fill-primary-color` is longer than `--color-on-primary`; the Tailwind map
  keeps markup short (`bg-fill-primary`, `text-on-fill-primary`).
- **Universal changes before Swash uses it,** by a review the owner approves, so the rename happens once, to the
  revised names.
- **Universal becomes a living spec here,** so a change to it is an owner decision and lands in the same change
  as the code it affects.
- **More generated CSS.** Each module adds output; DESIGN.md and the maps still summarise and link, so what
  Claude reads first stays short.

**Revisit if:** the owner changes Universal's core grammar; a published standard (such as the DTCG's naming
work) gains tiers that tools read directly; or the names prove hard for Claude to use, measured by the eval of requests reaching the right stage (role-correct token use with the new names against the old).
