---
id: cascader
name: Cascader
summary: Multi-level dropdown selection where choosing an option in one column reveals the next column of its children (e.g.
scope: component
appliesTo:
  - cascader
  - cascading select
  - multi-level dropdown
  - hierarchical select
  - country state city
requirements:
  - id: cascading-column-reveal
    rule: Selecting an option in column N reveals column N+1 populated with that option's children, replacing anything already showing in columns after N. This column-reveal mechanic, not a single dropdown, is the component's defining interaction.
    when: Any hierarchical selection where each level's options depend on the level above.
  - id: keyboard-nav-underspecified
    rule: "Use a keyboard model based on tree navigation, adapted to columns: Right arrow descends into the next level (opens the child column and moves focus into it), Left arrow ascends back to the parent level, and Up/Down arrows move focus within the current level's option list. This is an analogy to tree navigation, not a Cascader-specific standard."
    when: Any Cascader implementation.
  - id: partial-selection-policy
    rule: Whether a non-leaf selection is valid (e.g. selecting just "Country" without choosing a State or City) must be an explicit, deliberate configuration choice, not an implicit assumption either way.
    when: Any Cascader where the hierarchy has more than one level.
  - id: search-across-levels
    rule: Support typing to search/filter across all levels at once, showing matching full paths (e.g. "Asia / China / Beijing") rather than forcing level-by-level navigation for a known target — a real, common enhancement over the base column-reveal interaction.
    when: A Cascader whose hierarchy is deep or wide enough that navigating level-by-level to a known target is slow (roughly 3+ levels, or any level with many siblings).
defining:
  - cascading-column-reveal
  - keyboard-nav-underspecified
  - partial-selection-policy
---

## About

Country -> State -> City). Its keyboard behaviour follows the tree navigation analogy above.
