---
name: design-guards
description: Use when the developer wants the design to hold after the session ends ("keep this design from drifting", "add design checks to CI", "stop people typing raw colors"), or when a build or a system has just been accepted and nothing in the project yet catches drift. Reads the project's stack and the tools it already runs, recommends the few guards worth their cost at its stakes, sets up only the ones the developer says yes to in the project's own lint, tests and CI, and writes a short project map. Not for making or changing a design, and not for setting up a project's general tooling.
---

# Design guards

**The goal:** the design stays a system without anyone watching. When a teammate or a later session types a raw
color, breaks contrast or drops a label, something in the project's own lint, tests or CI says so, in the tools
the team already reads. Every check the plugin runs stops when Claude's session ends; a guard is the part that
doesn't.

**Why this shape:** a guard costs time on every commit or CI run and is one more thing the team maintains, and
each sees only part of a design. So the set is chosen for this project's stakes and tools, each guard is stated
by what it protects and what it can't see, and nothing is added without the developer's yes. The project is
theirs: a second linter beside the one they have, or a workflow in a CI they don't use, is the loudest way to
lose their trust.

## Look first

Read what the project runs, then say what you found in a few lines before recommending anything:

- the framework and styling (Tailwind, CSS modules, plain CSS, a component library), the package manager and the
  scripts in `package.json`;
- linters and formatters, and their config files (stylelint, ESLint, Biome and the like);
- the test runners, unit and in a browser (Vitest, Jest, Playwright, Cypress), and whether any page is already
  opened in a test;
- pre-commit hooks, and the CI the project uses and its workflow files, whichever host it is on;
- `design/`, when there is one: the tokens, the maps, `design/reasons.md` and the brief's `stakes`. With no
  stakes recorded, ask: a sketch, a product or a brand-level system.

Reading is all this does. A tool you expected and did not find is a fact to report, not a gap to fill.

## The guards

Each one is a goal first; the stack decides how. Recommend the tool that fits what the project already runs, and
say what you would use instead when the stack differs.

- **Off-system values.** Goal: a raw color, size or space where a token belongs fails a check someone sees.
  Failure looks like `#ff0000` in a component, or a Tailwind arbitrary value such as `bg-[#ff0000]`. In a project
  that lints styles with stylelint, a rule in that config; in one that lints JSX with ESLint, a rule against
  arbitrary values there; with neither, the Swash check (below) is the cheapest. It can't see a token used for the
  wrong job: the right value in the wrong role passes.
- **Accessibility in code.** Goal: missing labels, roles and alt text fail at lint time. The framework's
  accessibility lint plugin for the linter already in use (jsx-a11y for React, the Vue and Svelte equivalents).
  It can't see contrast, focus order or anything that only exists once the page is rendered.
- **Accessibility rendered.** Goal: a page that is rendered in a browser is scanned for what code alone can't
  show. Axe run on the key pages inside the browser tests the project already has. It finds only a part of the
  issues a person would; keep a person checking keyboard use, focus and meaning. Without browser tests this is the
  costliest guard to start, so say that rather than adding a runner for it.
- **Contrast of token pairs.** Goal: each text and background pair the system names stays above the floor in
  every theme, even when nobody renders the page. A small test in the project's unit runner that reads the token
  files and the contrast floor the rules hold [rule: text-contrast-minimum]. It can't see a pair the code makes
  that the system doesn't name.
- **Visual change.** Goal: a layout shift or a lost style is noticed before it ships. Screenshots of key pages
  compared to a baseline, in the project's browser tests or a service the team already uses. It finds that
  something changed, not whether the change is right, and a person has to accept each new baseline; where nobody
  will, it turns into noise that gets ignored.
- **The Swash check.** Goal: the whole set of design rules against the project's files, with its list of what it
  did not cover printed. It runs in Claude's session today, through the `check` tool. The local server's command
  line can also exit non-zero on findings (`--fail-on-findings`, exit code 3), but a project has no stable copy of
  it to run in a commit hook or in CI yet; getting it there is a separate piece of work, so recommend no hook or
  workflow for it, and say it is not there yet. It can't see what the rules don't name, and its own coverage list
  says which rules need a render or a person.

## Scale by stakes

- **A sketch** gets none, or the one cheapest guard: usually a lint rule the project's linter already makes easy.
  Checking in Claude's session is useful but is not a guard, since it stops when the session does. Say why more would cost more than it protects now and what to add if the
  stakes rise.
- **A product** gets off-system values, accessibility in code and accessibility rendered.
- **A brand-level system** adds token-pair contrast and visual change.

These are recommendations with reasons, not a fixed ladder: a small product with no browser tests may prefer
fewer, and a sketch headed for production may want the product set. Give the set you would pick, what each guard
costs on a commit or a CI run in the project's own terms, and let the person change it.

## Keep the team's tools, ask before changing anything

- An existing linter gets a rule, never a second linter. Stylelint present means a stylelint rule; Biome means
  Biome's rules.
- List every dependency you would add, every config, hook or workflow file you would change, and what each costs
  in time. Change nothing, and install nothing, until the person says yes, and then only what they said yes to.
  Without a yes the recommendation stays in the reply.
- Each guard says what it can't see where the team will meet it: in the rule's message, in a comment beside its
  config or in the test's name. A green run must never read as "the design is right".
- The guards are tools the project installs and owns. The plugin adds nothing to the project beyond what the
  person approved.

## The project map

Write `design/project-map.md` (create `design/` and `design/swash.json` as `{}` first when the project has none,
as the other stages do): where the project keeps its design, so a later session finds what exists before it
writes anything.

- By path, never values: the tokens and theme files, the global styles, the components, the pages and routes, and
  how the project runs, builds and tests (the commands, from its scripts).
- A few lines under a heading for each. A path that doesn't exist yet is left out, not guessed.
- Run the skill again and the map is refreshed to match the project. The map is a note to read, not a file the
  `validate-design` tool checks.

The making skills read it before they write code when it exists.

## Done when

- You reported what the project already runs, correctly, before recommending.
- Each recommended guard came with its goal, what a failure looks like, its cost, the option for this stack and
  what it can't see; the set fits the stakes.
- Nothing was added or changed without the person's yes; what they said yes to is set up and has been run once,
  and you report what happened.
- `design/project-map.md` is short, by path, and right.
- Your final message lists what each guard in place can't see, and what is not guarded at all.
