---
name: design-brand-kit
description: Use to propose a brand kit (colour, type, spacing and how to use them) from a brief, or from a chosen direction. Do not silently replace an accepted system or apply a proposal without the person's choice.
---

# Brand kit

**The goal:** a kit the person accepts, kept as token files that say when to use each value and why, shown on
a sheet they can judge, and moved into `design/tokens/` only on their yes.

**Think before the look:** read the [design-thinking core](../design-start/thinking.md) first. A kit serves what
the designs must get across and to whom, so each value's reason names the audience, the moment or the look it
serves, not only how it looks.

A brand kit is the second **system level**: a small set of named values with reasons, written into the project's own styling. Record it in `design/reasons.md` as the [system files skill](../design-system/SKILL.md) says, and offer the next level when the product outgrows it.

## Gather and generate

- Read `design/brand/brief.md`, including locked items and assumptions. If a system exists, ask the `context`
  tool by the job for existing tokens and decisions.
- Keep supplied brand assets and locked values intact.
- With no logo and the person wants one, the [logo skill](../design-logo/SKILL.md) makes it.
- The brief's `dislikes` outrank an aesthetic's usual values, and its `likes` are a reason to draw on: say which
  of them shaped the kit.
- A kit serves the design's [idea](../design-start/idea.md), or stays plain: settle which before its values.
- The aesthetic, type, color strategy and density are
  [calls that shape the design](../design-start/thinking.md#stakes-and-the-calls-that-are-the-persons): settle
  the ones that are the person's before generating the kit.
- If a direction or a mix of directions was chosen, build the kit from it: carry over its colour approach, type
  and cues, read any taste notes in the brief, and record which part came from which direction. If a strength of
  an aesthetic was chosen, keep the kit to that strength. If the person chose an aesthetic from the shortlist
  but no direction yet, the kit takes that aesthetic.
- If the brief has no registers yet, choose one to three from its goal, audience and how people meet the design,
  write them into the brief, and tell the person which you chose and why, before going on.
- Read the chosen aesthetic, the brief's registers and medium, and the sector with the `knowledge-get` tool.
  When no direction has been chosen yet, take one aesthetic that serves the brief's registers, medium and sector
  (list them with the `knowledge-search` tool, as the [directions skill](../design-directions/SKILL.md) does),
  and tell the person which and why: the kit then reads as a starting point the directions may change.
- **Colour needs a stated reason:** the brand first, then the aesthetic's colour character (its kit's colour
  section), then the sector's tone. Ask for the brand colour, and resolve one the person names with the
  `resolve-color` tool. If there is none yet, propose two or three candidates, each with its reason in one line,
  and let the person pick before generating. Choose by reason, not by ruling colours out.
- Choose a supported scheme type from the aesthetic, or from an aesthetic serving the register. Treat example
  palettes as examples.
- Choose the main theme from the brief and the chosen aesthetic's colour examples; their ground shows whether it
  is light or dark. Write `theme: "dark"` in `design/swash.json` when dark, and say why in the decision note.
  Offer an extra theme as a choice, never by default; when the person takes it, make it from the main theme's
  roles as the [system files skill](../design-system/SKILL.md) says for a direction's second theme.
- Use the `generate` tool with the `colour` generator, the brand colour, scheme type, seed and main `theme`.
  Design any chosen extra theme as its own palette, not an inversion of the main one.
- The colour generator's neutrals carry no hue, or a faint tint of the brand. When the aesthetic's colour section
  gives its greys a temperature (warm paper, cool concrete, a warm charcoal), give the `colour` generator that
  direction as `neutral` (a hue and a small chroma), so every neutral follows it and the report checks the pairs.
- Review the contrast report and every note, and judge the dark palette as its own design: check each colour on
  the surface it sits on, and tone down bright colours that glare on a dark ground. Explain adjustments and
  fills needing a boundary.
- Settle the semantic colors with the palette, since people read the state of things from them at a glance.
  The `colour` generator makes the four core ones (success, warning, danger, info), each a fill with its `on-`
  color and a `-text` shade for words on the page, and keeps them clear of the brand and the accent; its notes
  name any it moved. A semantic color the person has already agreed goes in as `semantic.colors`: it is kept,
  and the notes say if it clashes with the brand or another. Ask whether warning and danger
  need telling apart: a product with no real warnings can give them one color (`semantic.shareWarningAndDanger`),
  and the decision note says why. When the product carries a meaning of its own, such as money gained and lost,
  propose a named semantic color for it (`color.gain`, `color.loss`), say how it relates to the four (a loss
  that is the only red in the app can reuse danger; one shown beside real errors needs its own), and follow the
  audience in the brief where a culture reads a color its own way (in some markets red means a rise). A person
  who wants a semantic color off convention, such as a teal success, gets it, with one line on the cost: a
  signal people have to learn.
- Check text contrast [rule: text-contrast-minimum] and meaningful boundaries [rule: non-text-contrast-minimum];
  the `contrast` tool gives the nearest passing colour for a pair that fails, and the `color-vision` tool shows
  whether the set still reads for colour-blind people. Check the border used on inputs and controls on its own,
  since a border made to divide areas is often too faint for a control, and check status text on its tinted
  background in each chosen theme.
- Choose the typefaces before the scale: a pairing that fits the aesthetic's type section and the register,
  and that the stack can ship. One family is often enough; add a second only for a clear role (display against
  text, or a monospace for data). Prefer system stacks or font files the project can host itself, since
  artifacts make no network requests. Write the families as `fontFamily` tokens with sensible fallbacks, and say
  why in the decision note.
- Set the type steps with the `type-scale` tool. Review its sizes and line heights [rule: text-size-relative],
  and check the scale against the chosen faces: a face with a large or small x-height reads larger or smaller
  than its size suggests.
- Make the spacing with the `generate` tool's `spacing` generator.
- Where one rounded shape sits inside another, make the inner corner the outer corner less the padding between
  them, and never less than square.
- For each colour role, write when to use it and when not as the token's description (cancel is a secondary
  action, not danger). Quote a contrast figure in a description only from the `generate` tool's contrast report,
  which measures the colour as screens show it, and write only colours screens can show
  [rule: token-colour-displayable].
- An expressive brand declares its deliberate variety (accent rotations, a tilt range, a shape set) in
  `design/tokens/expression.json`.
- Describe brand motifs as a vocabulary, each with a job, and say where the brand stays plain; never a checklist
  for every page.
- Keep token files as a proposal in the sheet's folder, `design/work/<id>/tokens/`, not living tokens. Include
  the extra theme under `tokens/themes/` only when the person chooses it.

## Make a sheet

- Create `design/work/<id>/index.html` and `manifest.json`; make the page self-contained with inline or local
  assets and no network requests.
- Set manifest `id` to the folder name, `stage` to `brand-kit`, and use a known `medium` and its `canvas`.
- Show palette roles in the main theme and any chosen extra theme, useful text and surface pairings, type and
  spacing in context, and an ordinary control or content group to show the kit in use.
- Mark important elements with unique `data-swash-id` values. Mark components and tokens only when their
  targets exist [rule: artifact-marks-known].
- Check that the sheet, tokens and notes agree: no rounded example in a square kit, no typeface the notes rule
  out.
- Run the `validate-design` tool on the sheet's folder and the `check` tool on its page; address findings and
  explain anything unresolved.
- The brand guidelines document is made by the `board` tool (see "Write the brand notes"), not by hand.

## Write the brand notes

The `board` tool writes the brand guidelines document (`design/board/kit.html`: cover, voice, logo, colour, type,
pictures, components, mediums, for approval), the same way each time and with a tune panel. It reads the tokens, the brief
and `design/brand/logo.svg` itself. What it cannot read from them is yours to write, in `design/brand/guidelines.md`,
as front matter beginning `id: guidelines` (the prose body is for people and is not read). Every part is optional,
and a section with no notes is shown as missing, so write only what you have a reason for:

- `voice`: `intro`, and `lines`, each `say`, `not` and `why`.
- `logo`: `versions` (`name`, `file` in `design/brand/`, `use`, and `on`, the color token names that version is shown on when not `allowedOn`), `clearSpace`, `smallest`, `colours`, `dont` (a list), and the grounds the logo may sit on: `allowedOn` (colour token names such as `structure`, most preferred first) and `notOn` (such as `primary`). The cover and the logo tiles follow them, so write them when the rules forbid the action colour; **put the logo's ground rules in `allowedOn` / `notOn`, not only in prose**: the board reads those fields and cannot understand a sentence such as "not on tomato red", so a ban written only as prose leaves the cover on the action colour. `dont` is for people (a colour token name in it also counts). Without `allowedOn` the cover is the action colour unless `notOn` or `dont` names it.
- `fonts`: a `family`, a `file` (relative to `design/`, so the page loads it from the folder) and optionally `weight` and `style`, for each font file the kit ships; the family is the one the font token names. Without them the page falls back through the token's stack, and says which face is missing and what stands in. Text in the notes may use `code`, **strong**, _emphasis_ and [links](https://example.test); other markup is shown as written.
- `pictures`: a `name` for each drawing, illustration or photo the brand has, with `file` (relative to `design/brand/`, such as `crops/tomato.svg`), `kind` (`drawing`, `illustration` or `photo`) and `use`. A picture with no `file` yet shows as a labelled placeholder ("Tomato: drawing to come") and is listed under still to do. Picture files in `design/brand/` the notes do not name are shown too.
- `scripts`: a `script` and a `sample` line for each script the brand has to set (shown in each face).
- `mediums`: a line per medium of the brief (`web`, `social-image`, ...); a medium the brief does not name may be added.
- `approval`: `confirm` and `todo` lists.

Run the `board` tool once the tokens are accepted and in `design/tokens/` (it reads the accepted kit, not a proposal in `design/work/`), and again after the notes change; it reports any field it cannot read, and then makes the page without
the notes. Do not write a guidelines page of your own: the tool's page is the one the person reads, and prints from their browser to get a PDF (each section starts a page).

Give each duration and easing token a `$description` that says what it is for ("Panels open"): the kit page shows
it moving under those words, so the person can say which movement is too slow.

## Decide

- Show the sheet, proposals, report and notes, as "Showing options" in the [start skill](../design-start/SKILL.md)
  says. Ask what to keep or change.
- When the person accepts a sheet in their own words, call the `apply` tool with the sheet's id and a note: id,
  decision, reason type, why in prose and the options considered with why each lost, each sheet not taken under its exact
  label (that takes it off the review page). It moves the sheet's
  `tokens/` into `design/tokens/`, writes the decision note and regenerates the projection: the CSS and the token and component maps
  in `design/maps/`, which `design-build` reads first. Then add the note's id as
  `decision` in the chosen sheet's manifest.
- Do not claim approval that was not given, and never call `apply` on your own judgment. Keep rejected work and
  reasons for later review. Leave proposals in `design/work/` until accepted.

If no person is there to answer, follow "When no person is there to answer" in the
[start skill](../design-start/SKILL.md).

When the request started this stage as part of a run, go back to the plan in "Run the request" in the [start skill](../design-start/SKILL.md) when you finish.

If a tool this skill names is not offered, follow "The tools" in the [start skill](../design-start/SKILL.md).
