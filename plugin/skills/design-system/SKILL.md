---
name: design-system
description: Use when the developer asks for their design system's files ("give me tokens for this teal", "set up the theme variables", "write a DESIGN.md"), or when a task needs the system before the work (a second page, a component library). Settles how much system the project needs, then writes it in the project's own styling (CSS variables, a Tailwind theme, SCSS variables, a component library's theme) and, for a growing system, the token and component maps and a DESIGN.md, without a brand kit. Not for a brand kit with directions and a guidelines page, nor for bringing an existing theme in.
---

# Design system files

**The goal:** the system the project needs, no larger, written where the project's own styling keeps its
values, from a choice the person accepted: the values by role name, and at the larger levels tokens in
`design/tokens/`, the token and component maps and a `DESIGN.md`, with no brief, directions, guidelines page or
board they did not ask for.

**Why:** the files are what the code needs. A brand kit is one way to arrive at a system, and the right one when
the look is still open; a request for "Tailwind tokens for this teal" has already settled the look. Taking the
person through directions first spends their time on a choice they made. They still accept the values before they enter `design/`, because those then drive every page.

## How much system

Before writing any value, settle the project's **system level** with the person, say which and why in a line,
and record it in `design/reasons.md`. Take it from the request, the brief's `stakes`
(`sketch`, `product` or `brand`) and what the repo has. When those don't settle it, ask. A `sketch` gets no system
beyond the values the thing uses, unless the person asks for one. Write the file in
[its format](../design-start/artifacts.md#designreasonsmd): front matter first (`id: reasons` and the named
defaults the design keeps, `defaults: []` when none), then the level and the other reasons in prose. The tools
read the front matter, and a file of prose alone is refused. The three levels:

1. **A themed library.** The project uses a component library as it is. Set the library's own theme values (its
   variables or its theme object) from the brand or aesthetic, in the one place the library reads them, and
   write no token files and no maps. Every component of the library follows at once, which is also how an early
   prototype looks on-brand in minutes. Skip the rest of this skill's token steps.
2. **A brand kit.** The brand owns a small set of named values with reasons (colour roles, type, a few spacing and
   radius steps), written into the project's styling. Pages use those names, and components
   become the product's own as pages need them.
3. **A growing system.** Tokens, component entries and their maps, each added when a page first needs it, for a
   product with many pages, several people or sessions building on it, or more than one medium.

The level can rise (a second page, a shared component, a teammate, a second medium). When it does, offer the next
level and let the person decide. A level is a starting point, not a cage; a one-page site is not a reason for
a token library, and a product that many sessions build on is not a reason to stay at a few values.

## Start from what the request gives

- **A system already in `design/`:** nothing is generated. Run the `project` tool: it writes the CSS, the maps
  and `DESIGN.md` from the tokens. "Write me a DESIGN.md" on such a repo is this.
- **A theme or styling config already in the repo (a Tailwind theme, SCSS variables, a library's theme file), and no `design/`:** (the adopt scan reads CSS, JSX and TSX only; for other files read them yourself and say what is unchecked) the system is read from it, not
  generated: use the [adopt skill](../design-adopt/SKILL.md).
- **Otherwise,** take the choices the request or the brief gives: a colour (resolve a named one with the
  `resolve-color` tool), a type pairing, a density. Ask only for what is missing and cannot be inferred; a
  colour is the one thing worth asking for. Say what you chose for the rest and why in a line each: a colour
  scheme that suits the colour and the product, a body face the stack can ship, a space unit of 4 or 8. At
  `product` and `brand` stakes, the ones that shape the design are the
  [person's calls](../design-start/thinking.md#stakes-and-the-calls-that-are-the-persons).
- **The stack comes from the repo,** not from a default: read how the project keeps its values (CSS custom
  properties, a Tailwind theme, SCSS variables, a CSS-in-JS theme object, a framework's theme file) and which
  component library it already uses, if any, and write there. The `check` tool reads CSS, JSX and TSX, so say what
  it can't see on the stack in front of you.

The steps below put tokens in `design/tokens/`, which a growing system needs. At the first two levels the values go straight into the project's own styling, by role name, with the person's yes in chat. A brand kit made with the [brand kit skill](../design-brand-kit/SKILL.md) is accepted into `design/tokens/` and so brings the projection and the maps with it; they are harmless at this level, but nobody needs to read them. Write `design/swash.json` only when `design/` holds tokens or components; `design/reasons.md` holds the level and the colour reason.

## Propose, accept, apply

- Make the tokens with the `generate` tool (`colour`, and `spacing`), and the type steps with the `type-scale`
  tool, written as token files beside them in the proposal. Check every text pair with the `contrast` tool, as
  the [brand kit skill](../design-brand-kit/SKILL.md) does for colour and type; read its steps for the reasons
  behind each choice, and skip its directions, sheet and brand notes.
- Write `design/swash.json` if it does not exist, with the projection the stack uses. At the first two levels the
  stack's own variables are the projection, written once by hand into the one place the library or Tailwind
  reads them; from the point `design/tokens/` exists (a growing system), the `project` tool writes them from
  the tokens, which is what keeps the library's components following the system. For Tailwind, `"maps": ["tailwind"]` (it needs `orgPrefix` or `projectPrefix`,
  since Tailwind already uses the plain names, so choose a short prefix from the project's name and say so); for
  shadcn, `"shadcn"`. A stack with neither gets the plain CSS variables. When the main theme is
  dark, `"theme": "dark"`. For a project on Tailwind v3, add `"tailwindVersion": 3`: the `project` tool then
  writes `design/maps/tailwind.config.js` (the colours as the token variables, dark mode as the same variant) in place
  of the v4 CSS. With either, Tailwind's default colors are removed; the `project` result says so in `notes`, so tell
  a person whose code already uses classes such as `bg-gray-100`.
- A web app needs a dark palette as well as a light one, each designed on its own; the `generate` tool makes both,
  and the projection follows the person's system setting with no switch. A switch is `design-build`'s, and only
  when asked.
- **The second theme of a chosen direction.** A direction is built in one theme, so when the system starts from
  it, make the other theme as its own step. Work from the direction's roles, not by inverting its values: what
  the ground, surfaces, ink, lead color and accent each do, and what the aesthetic says about its other ground.
  A dark direction's light theme still needs the lead color to read as the brand on a light ground, which
  usually means a different value. Write it as a theme file in the proposal, run the `contrast` tool on every
  text and control pair in both themes, and show the two themes side by side with the contrast table before
  the person accepts.
- Show the proposal in `design/work/` with the contrast report, and wait. Call the `apply` tool only when the
  person accepts it in their own words, with the decision note, as the [start skill](../design-start/SKILL.md)
  says. It moves the tokens into `design/` and runs the projection.
- Run the `project` tool again when the settings changed after that. A hand-written file at a generated path
  stops it; a hand-written `DESIGN.md` is the person's own, so it is left as it is and the result's `kept` list
  says so. Tell the person, and do not merge into it.

## Each token when it is first needed

A system grows by use, not by checklist. When a page needs a value for a role the system has no token for:

1. Look for a token that already serves the role (the `context` tool, or the token map when there is one). A
   gray for caption text is `color.text.muted` if that exists; do not add a near twin whose value and role nearly
   match.
2. Only when none fits, propose one token named by its role, with a description of when to use it, and use it by
   name. The next page that needs the role uses the same token. At the themed-library level the "token" is the
   library's own theme variable.
3. Code never carries the raw value.

[Components grow the same way](../design-build/SKILL.md#the-pieces-a-page-needs): made when first needed, each
starting from what the last one settled.

A change to a value is a change to its token (or the library's theme variable): the projection carries it
everywhere and no page or component file is edited for it.

## Corners

Settle whether the system has rounded corners at all, and its largest one, before writing any radius. Where boxes
sit inside boxes, write each outer corner as a sum from the inner one, in the project's styling: the rule, and
where it does not apply, is `corners-fit-inside-out` in the library's `visual-micro-craft-polish` UX entry (read it
with the `knowledge-get` tool).

## Semantic colors

A semantic color means one thing everywhere in the product, so people read a state without reading a word, and
the brand never looks like an alert. The `colour` generator makes the four core ones for every system: success,
warning, danger and info, each a fill (`color.danger`, for toasts, banners, badges and the destructive button)
with its `on-` color, a text shade (`color.danger-text`, for an inline error or a word in a status color), light
and dark values, and its contrast in the report.
It places them after the brand and the accent and moves one that would land near them to the far edge of its
own family, so an orange brand gets a crimson danger and a blue brand a cyan-leaning info; read its notes and
pass the moves on.

- Name them for their meaning (`color.danger`, never `color.red`), and give each a description of what it means
  and where it goes: toasts, alerts, banners, inline errors, badges, destructive buttons and confirmation dialogs.
- Never borrow one for decoration, for a chart series or for the brand, and never give the brand's color a
  status job: the moment a status means two things, it means neither.
- Warning and danger may share one color when the person says the product needs no difference; record why.
- A meaning the product adds (gain and loss, up and down, "submitted", a severity scale) is a token of its own,
  named for the meaning, with a description that says how it relates to the four. A meaning that is already one
  of the four reuses it. Where the audience reads a color its own way (red for a rise in some markets), follow
  the brief and say so.
- Each state carries an icon, a word or a shape as well as its color, so it still reads for someone who cannot
  tell the colors apart.

## A deliberate departure is its own token

When one use is meant to differ from the kit (a promotional banner in a warmer accent, a dense admin table with
tighter spacing), add a **purpose token** named for it (`color.promo.accent`, `space.table.dense`), with a
description saying what it departs from and why, and leave the kit's token unchanged. When a value in the repo
sits close to the kit's but not equal and no reason is recorded, ask whether the difference is chosen before
treating it as a departure, then move it onto the kit's token or a purpose token by the answer; never leave the
raw value.

## When the maps earn their place

- **The token and component maps** (`design/maps/tokens.yaml`, `design/maps/components.yaml`) answer "which
  token, which component, does it exist". They earn their place at the growing-system level, when the system is
  too large to see at once or several sessions build on it. At the other levels they are files nobody needs to
  read; the `project` tool still writes them whenever `design/` holds tokens, so say that and don't build on them.
- **The `DESIGN.md`** is for a system others read from outside the repo; offer it at the growing level, or when
  asked.

## DESIGN.md

The `project` tool writes it at the repo root in Google's DESIGN.md format, as a generated file: the tokens in
the front matter and a few lines in each section that point to the maps, the component entries and the brand
notes. `design/` stays the one source of truth, so a change goes into `design/` and the `project` tool rewrites
the file; never edit it by hand. The `check` tool reports it stale like the CSS.

## Done when

- The level is recorded in `design/reasons.md` with its reason, and the values live where the project's styling
  keeps them, by role name.
- The files asked for exist and the `check` tool's `generated-files-current` has no finding.
- No direction, brand notes, guidelines page or board was written unless the person asked for one.
- You report the files written, the choices you made for the person and why, and what they could still choose.
  Offer the [brand kit](../design-brand-kit/SKILL.md) in one line as a later step, not as a step to take now.

When the request started this stage as part of a run, go back to the plan in "Run the request" in the [start skill](../design-start/SKILL.md) when you finish.

If a tool this skill names is not offered, follow "The tools" in the [start skill](../design-start/SKILL.md).
