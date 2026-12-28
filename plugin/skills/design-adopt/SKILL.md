---
name: design-adopt
description: Use when bringing an existing project's theme and components into a design system in design/. Do not use to start a new design system from scratch.
---

# Adopt

**The goal:** the project's existing theme and components, observed into a proposal the person confirms, with
every guess marked as a guess, so the system starts from what the code already does.

- Run the `sync` tool and read every file in its proposal and its skipped items.
- shadcn's variables come in under their own names (`--primary` as `color.primary`, `--radius` as `radius.base`), and any other one-word variable in the group its value belongs to. Read `computed` in the result: each `calc()` came in as the value it worked out to, so it no longer follows the variable it was built on. Tell the person which ones.
- The theme scan brings observed dark values into `tokens/themes/dark/` when the main theme has the same tokens; review those values and skipped declarations.
- Propose `color.primary`, `color.background`, and `text.body` as aliases to suitable observed tokens. Mark each `$extensions.swash.source` as `inferred` and give a one-line reason in `$description`. If a suitable observed token is missing, report the gap rather than inventing a value. When the `sync` tool skipped a suitable variable (its skipped items say why), propose that token from the variable's observed value, marked `inferred`, and name the skip in the reason.
- Keep only reusable components: remove entries for the app's root and its pages, and fold a library component's sub-parts (a dialog's header and footer) into the parent's entry.
- Read each discovered component's code and usage. Fill its "Use it for" and "Do not use it for" sections and mark the prose as inferred, in [the component format](../design-document/formats.md#a-component-entry).
- Settle the system level with the [system files skill](../design-system/SKILL.md): a project happy with its
  component library as it is needs its theme values set, not a token library, so say which level the adoption
  serves and why before proposing tokens.
- The `sync` tool reads CSS, JSX and TSX. For SCSS variables, a library's theme file or Vue, Svelte and Astro files it sees nothing: read those files yourself, and say what is unobserved.
- Show the person what was observed, what was inferred, and what was skipped. Ask them to confirm the proposal.
- Call the `apply` tool only when the person accepts the proposal in their own words, with the required decision note, as the [start skill](../design-start/SKILL.md) says. It projects the CSS and the token and component maps in `design/maps/` for the accepted system.
- After acceptance, move the code onto the generated variables, using the `check` tool's off-system and drift findings to guide the work. Check again and report what remains.

When the request started this stage as part of a run, go back to the plan in "Run the request" in the [start skill](../design-start/SKILL.md) when you finish.

If a tool this skill names is not offered, follow "The tools" in the [start skill](../design-start/SKILL.md).
