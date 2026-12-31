---
name: design-build
description: Use when the developer asks for a page, screen or view built in their own project, in a named aesthetic or mood ("a vaporwave home page for my banking app") or on the design system the project keeps in design/. Builds one route as real UI in their stack (theme, the pieces it needs, page), runs it and checks it. Not for choosing between directions, proposing a brand kit, changing the system itself, or decks.
---

# Build a page

**The goal:** one real page in the developer's own stack, running in their dev server, plainly the aesthetic they
asked for, right for their sector, and made of pieces that are this product's own. When the project keeps a design
system in `design/`, the page is built only from it: its components, its tokens and the reasons recorded for them.

**Why this shape:** a page built from the project's system stays on it without anyone watching; one that invents a
value or a component in the page drifts from it.

**Think before the look:** read the [design-thinking core](../design-start/thinking.md) first. Its answers for
this page open `design/reasons.md`, before any aesthetic, palette or layout is chosen.

Building, type-checking and linting stay the developer's: this skill checks the page in the dev server.

## One component

**The goal:** one component that looks like it was always part of the person's product, that they can try and judge
without reading code, and keep. It is how a system grows by pieces someone chose. Asking for one gets one: not a
button library for a price card, and not every state times every size.

- **Read the system first,** and the page it would sit on. Ask only what changes the result: usually what it is for
  and what goes in it. A good component does one job, holds the person's real content, works with a keyboard, and
  shows only the states it really has.
- **Until they keep it, it is a mockup:** `design/components/<id>.html`, as
  [a component's sample](../design-document/formats.md#a-components-sample) says, holding the real thing working,
  each of its states side by side under a plain name, long words, nothing in it where that can happen, each theme,
  and it in place on one of their pages where one fits. The review page's Laptop and Phone switch shows the phone.
- **Only the system's values.** When it needs one the system lacks, say which and propose the addition; never a
  one-off color or size.
- **Offer options when the choice is theirs:** when two good answers would suit different people, or trade one
  real benefit for another, put your pick in the sample and the others beside it as
  [other ways](../design-revise/SKILL.md#other-ways-to-do-a-part) to do its outer part, so they choose in place.
  When they differ only in looks, or one is plainly better for this product, make the one and say so.
- **Its reason needs no `design/reasons.md`,** which is for pages: give it in your message to the person, and in
  its entry when they keep it.
- **Show it.** Run `board` and `check`, look at it at laptop and phone widths, and give them the review page, where
  it is listed under Components.
- **Keep it** when they say so: build it the way the project builds components (its framework and library), write
  [its entry](../design-document/formats.md#a-component-entry), and take the mockup mark and the in-place view off
  the sample, which then joins the brand kit page. A mockup is plain HTML: in a framework project, say that keeping
  it means building it again there, and that the real one is seen on the dev server.
- **"Show me our button"** opens the same way: write its sample from the code when there is none, without the mark.

## Settle the brief

Read `design/project-map.md` (from the [guards skill](../design-guards/SKILL.md)) first when it exists: it says where the project's tokens, components and pages live. Read `design/brand/brief.md` and `design/` (from `design-package`) when the repo has them: the brief's sector
and registers, and the stories the page must meet. Infer the rest and ask only what you can't:

- **The page:** a web page, an app screen or a web app view, and its job. That names the medium entry.
- **The aesthetic,** named or found by mood with the `knowledge-search` tool (`kind: aesthetic`), and **how far
  to take it.** The developer's "minimal / standard / maximal" are the kit's _a touch / themed / immersive_;
  with no word, take the level the sector entry suggests. A chosen direction in `design/work/` names it.
- **The idea,** as the core's last question says: none, or one, [found](../design-start/idea.md) before the look.
- **The sector,** from the brief or the product (a banking app is finance).
- **The stack,** read from the repo, never asked when it is there: the framework, where styling values live, and the
  components it already has, its own or a library's. With no project, ask, and propose the stack that fits the job
  and what the person already knows, with the reason (one page may need only HTML and CSS). The `check` tool reads
  CSS, JSX and TSX, so say what it can't see on the stack you are in.
- **The brand,** if the product has one: a logo colour, an existing theme, colours the brief names.
- **The stakes and the calls,** as the [core](../design-start/thinking.md#stakes-and-the-calls-that-are-the-persons)
  says: they set what is confirmed or chosen by the person before you build, rather than inferred.

## Read the library

With the `knowledge-get` tool (an entry's id and its kind), read the medium entry (its "Bringing in an
aesthetic and a sector" section says where the aesthetic lands on this kind of page, and its "How to make it"
section how to build it), the aesthetic kit (spirit, colour, signature, what success looks like) and the sector
entry (protected zones, expressive zones, how far an aesthetic goes). Find the UX guidance for this kind of page
(a form, a settings page, a dashboard, a checkout) with the `knowledge-search` tool (`kind: ux`) and follow the
requirements that apply. Queries describe the job, never the developer's code. Note each entry's id: the page
names them.

A page that needs a picture of its own (a hero, a section header, a post image) is drawn while looking: read the
`pictures` entry with the `knowledge-get` tool, then draw, run `node "${CLAUDE_PLUGIN_ROOT}/scripts/look.mjs" <picture.svg> --size <label>=<w>x<h>`
at desktop and phone width and as a thumbnail, ask what a stranger would call it and whether every element is in the
aesthetic, and revise. A picture over about 100 KB of SVG goes in as a rendered PNG, its SVG and generator kept in
the design folder. The final message gives the rounds each picture took and names any that still does not read.

## Reasons before the page

A [single component](#one-component) is not a page and needs none of this.

Before the page's first file, write `design/reasons.md` (with `design/swash.json` holding `{}` beside it when
the project has no design folder yet, since a design folder needs one). Start with the answers to the
[core's questions](../design-start/thinking.md) for this page, a line or two each: who arrives and their job,
the moment, what comes first, the focal point and the one action, what they doubt, and who can't use it the
usual way. The content answers them first. Then write each
choice (the aesthetic and how far it goes, the palette, the type, the layout, the two or three signature moves)
with its reason, from the brand first, then the aesthetic, then the sector or the brief.

**Why before:** a reason written before the page is a constraint that shapes it; one written after is a caption that
fits whatever came out. In the test behind this, reasons written without knowing the named defaults only dressed up
the current one.

**Named defaults** are patterns generated design falls into whatever the brief, so they read as no choice at
all. Each is allowed when the brand, the aesthetic, the sector or the brief gives a specific reason for it:

- a cream page with deep green ink or bands, or a marigold accent (and a cream or orange wash with green accents) [rule: palette-orange-green];
- an eyebrow, a small spaced-capitals label or pill above a headline [rule: eyebrow-justified];
- a pill or badge that states nothing about an item, such as "Now launching" beside a logo or "New" on a section; one that carries a status, a count, a tag or filter, or a selection is where they belong [rule: pill-badge-justified];
- numbers on things that are not steps [rule: numbered-non-sequence];
- gradient text [rule: gradient-text];
- cards inside cards [rule: card-in-card];
- a coloured bar down a card's side [rule: card-side-bar];
- shadows on most cards [rule: card-shadow-most];
- a row of three equal cards more than once [rule: card-row-three].

They are what plain builds produce now, and they change as the defaults move. List each one the page uses in the
front matter, with where its reason comes from (`brand`, `aesthetic`, `sector` or `brief`); with none, `defaults` is
`[]`:

```markdown
---
id: reasons
defaults:
  - rule: palette-orange-green
    source: brand
    reason: Cream and deep green are the shop's own colours, on its sign and its bags.
---

**Person and job.** Someone near the hardware aisle, on a phone, needing a tool once ...

**Palette.** White ground, ink text, one safety yellow for action. Reason: ...
```

The `check` and `verify` tools read the front matter: a named default with a reason and its source is not
reported, and the report names the reason it accepted; without one, the finding asks for the reason or another
choice. The file is the project's: a reason in it covers that default on every page the project checks, so
give one only when it holds for the whole product. The check proves a reason was recorded, not that it is good: a reason that would fit any page is a
caption, so choose again.

## Build on the project's system

When `design/` holds tokens or components, look them up before writing anything:

- Read `design/maps/tokens.yaml` and `design/maps/components.yaml` first (the `project` tool writes them with the
  CSS). They list every token and component by its job, so you know what exists before you ask: a token by its
  `use`, never by how it looks, and a component before you propose one. The `context` tool then gives the detail. A
  map that is missing or stale is the `check` tool's `generated-files-current` finding: run the `project` tool, then
  read it again. With no `design/tokens/` there are no maps: read `design/components/`, `design/contracts/` and the
  project's styling themselves.
- Build from the chosen layout's `tree.yaml` when there is one in `design/work/`: every element serves a node
  of the tree.
- For each piece of the page, find its component in the component map, then ask the `context` tool by the job, in plain words ("confirm deleting a project",
  "filter a long list"). Take the best match, then ask by its id for the full entry. Use a component for what
  its "Use it for" says, never for what its "Do not use it for" says, and build every state the entry lists.
- For each colour, type size and space, ask the `context` tool by the job ("muted text on a card", "gap between
  form groups") and take the token whose description fits the role. A token with the right value but the wrong
  role is the wrong token.
- Follow the decisions each answer returns, and note their ids for the report.
- Build from the choice that stands: a decision carrying `replacedBy` was changed later, so follow the note it
  names, since the older one only records what the person moved away from.

When something is missing:

- **No component fits.** Make it as [a piece the page needs](#the-pieces-a-page-needs).
- **No token fits the role.** Don't type the value and don't borrow a token made for another role. Make the
  value with the `generate` tool, or the `ramp` and `type-scale` tools, put it in a proposed token file at
  `design/work/<id>/tokens/<group>.json` named by its role (`space.page`, `color.on-action`) with a
  `$description` of when to use it, and tell the developer; it joins `design/tokens/` only when they accept it,
  through the `apply` tool. Until then the check reports the raw value: leave that finding open and name it.
- **A fact is missing,** such as a state, a behaviour or an error message the entry does not give, or a gap the
  `context` tool reports. Ask. When no one is there, follow "When no person is there to answer" in the
  [start skill](../design-start/SKILL.md).

## Write the theme

### When the project already has a theme

A theme belongs to every page that uses it, so new values in it restyle pages nobody asked about. Look for one
in the project map, in `design/` and in the stylesheet the app loads. If the app's own pages already use its values,
it is a theme; an untouched scaffold has nothing to protect.

When there is one and the person asked for a page in a different look, ask before writing any theme value which of
these they want, naming the pages each would change:

- **Only this page** (recommend this: it reaches least). The look's values sit under a class or attribute on the
  page's own root, by the same role names, so the library's components pick them up there and every other page
  stays as it is. A menu, dialog or toast the library draws at the end of the body sits outside that root, so give
  it the same class. When the project keeps a system in `design/`, the look's values are proposed tokens of their own
  in `design/work/<id>/tokens/` that the page's class reads, and the system's tokens stay as they are. The check
  reports those values until the person accepts them: leave the findings open and name them.
- **A theme the app can switch to.** The values join the theme file as a named theme beside the current one,
  which stays the default. It needs something that turns it on, and it has to work on every page.
- **The site's theme.** Every page takes the new look, so every page needs looking at again.

Change the site's theme only when the person says so in their own words, in the request ("make the whole site
vaporwave") or in answer to this question, and keep those words in [a decision note](../design-start/artifacts.md#a-decision-note).
A request that already names one of the three needs no question. With no one there to answer, keep the look to
the page and say so.

### Where the values go

With a system in `design/`, the theme is its tokens: run the `project` tool so the stack's variables (CSS, Tailwind,
a library's) come from them, and change a token only through a proposal. Without a system, and when the work is a
second page or a component library, offer to write one first with the [system files
skill](../design-system/SKILL.md), which settles how much system the project needs; the person may decline. Either
way, record the level and why in `design/reasons.md`, and say it in a line, before the first value. For one page,
write only the values this page needs (colour, type, radius, shadow, surface) where the stack keeps them, by role
name. Find out first:

- **Where values live and what reads each one.** Use the names already there. A new one follows their pattern, is
  registered wherever they are, and says its role (`surface-raised`), never its value.
- **What breaks if a name goes.** A part this page doesn't show may read it, so change its value; never drop or
  rename it. Each color name still read points at the system's color, never a version of its own.
- **How light and dark are switched,** and which one people see first: in a new theme that one carries the
  aesthetic's own ground, even a dark one, and the other is a version of it, not a second look.

**Corners fit from the inside out.** Settle whether this design has rounded corners and how round; then write each
container's corner as a sum, by the `corners-fit-inside-out` requirement of the library's
`visual-micro-craft-polish` UX entry (`knowledge-get`).

**Colour needs a stated reason:** the brand first, then the aesthetic's colour character, then the sector's tone, in
one line at the top of the theme ("Primary from the brand's teal; surfaces from the kit's dusk gradient; money stays
in plain ink, as finance asks"). Choose by reason, not by ruling colours out. Build each scale with the `ramp` tool
from the seed you chose, resolve any colour the brief names with the `resolve-color` tool, and set the type steps
with the `type-scale` tool. By default the ramp keeps the seed's own saturation, so its anchor shade is the seed you
chose, and a muted seed (midnight navy, ivory, antique gold) or a grey gives a muted or grey scale; pick the style
for how the kit spreads its lights and darks. Set `saturation` to `vivid` only when the kit wants every shade at
full strength (neon, pop), and read the `anchorDistance` it returns: above about 2 the scale no longer holds the
seed, so keep the seed itself as the brand value and say so in the theme's color line. Set `ends` when the kit's
lights or darks lean warm or cool (warm paper highlights, cool ink shadows): `subtle` by default, `clear` when the
lean is part of the look. A seed with no hue at all (pure grey) has nothing to turn, so it doesn't lean. Check every
text and control pair in the theme with the `contrast` tool, with `fix` set to get the nearest passing foreground
and the set with the `color-vision` tool, before the page exists. Under a
translucent text colour, pass the opaque colour it sits on.

**Semantic colors keep their meaning.** A saved toast takes success, a form error and a destructive button or
confirmation take danger, a hint takes info, and none of them takes the brand's color. Use the system's semantic
tokens: the fill (`color.danger`) with its `on-` color for a toast, a badge or a destructive button, the text shade
(`color.danger-text`) for an error message or an icon on the page; if it has none, add them with the [system files
skill](../design-system/SKILL.md) first. Each state also carries an icon, a word or a shape. A meaning the product
adds (a gain, a "submitted" status) uses its own named token.

Fonts: load a display face the way the project loads fonts, and keep a plain companion for body text.

## Light and dark

A web app supports both modes, and both come from the system's tokens: its light palette and its own dark
palette (`design/tokens/themes/dark/`, written by the `generate` tool as a design of its own). A mode never
falls back to a library's default colours, and you never make dark by inverting light. If `design/`
has no dark palette and the app is a web app, offer to add one with the [system files skill](../design-system/SKILL.md).

- **By default the app follows the person's system setting** (`prefers-color-scheme`), with no switch. The projected
  CSS already does this with no flash, so the page needs no script: use the token variables and nothing else. Where
  the project uses Tailwind, the CSS the `project` tool writes makes `dark:` follow the same setting and
  `data-theme`, and its v3 map's utilities (`"tailwindVersion": 3` in `design/swash.json`) already read the tokens.
- **Add a switch only when the person or the brief asks** for one ("with a dark mode toggle"). It offers system,
  light and dark, sets `data-theme` on the root, remembers the choice and loads without a flash. Take
  [`mode/init.js`](mode/init.js) (inline in the head, before first paint: that placement is what stops the flash)
  and [`mode/switch.html`](mode/switch.html), port them to the stack's components, and style the switch from the
  system's tokens and component entries.
- **Check both modes** before you call the page done: the `verify` tool renders each page in each palette and
  names the mode on every finding; fix a finding in the mode it names. Check each text pair in both palettes with
  the `contrast` tool.

## The pieces a page needs

**The goal:** someone who knows the components the project started from can't tell the page was made with them, and
someone on a keyboard can't tell they were changed. Only what the pages use exists, and each piece, good the way
[one component](#one-component) is, makes the next one easier.

**First, whose look is it?** A developer happy with their library as it is gets its theme values set and nothing
restyled: the [themed library](../design-system/SKILL.md#how-much-system) level, a good answer, and a sketch's. At
the other levels each piece becomes the product's own when a page first needs it. When neither the request nor
`design/reasons.md` says, ask.

- **Look before you make:** for one of ours that does the job, then the nearest the library has, then make it new.
  Extending a piece beats a near twin; a deliberate difference is a named variant with its reason.
- **Read the material.** Its source, types and theme, and the pages using it, show what a part does and how it is
  meant to be changed. Its focus, keys, announcements and positioning are hard to get right: try them before you
  change it and after, keep what works, and fix or name what never did. Everything seen is this product's to decide,
  in every state: shape, edge, depth, density, type, icon, motion. A default stays because it suits this product.
  Change it the most supported way that reaches every state, not through its internals, and say which and what an
  upgrade could undo. Ask about what the project doesn't show.
- **The first piece sets the standard:** how a control says it can be pressed, how focus and error look, how tight
  things sit, how a surface comes off the page. Settle each once, where the next piece will look: a value as a
  token, shared behavior as [a contract](../design-document/formats.md#an-interface-contract), a reason in
  `design/reasons.md`. The next starts by reading those, and from its nearest relative.
- **What people must read or act on** (the sector's protected zones: amounts, errors, consent, anything destructive)
  is ours too, its meaning, labels, states and legibility ahead of the look. Where a knowledge entry says "plain",
  read clear, not stock.
- **It joins the style guide as it is made,** its [entry](../design-document/formats.md#a-component-entry) and
  [sample](../design-document/formats.md#a-components-sample) in `design/components/`: on the brand kit page, or the
  review page's Components until `design/tokens/` exists. They let the next person find it, use it right and know
  what not to change, so write only what the code doesn't show. It needs no mockup or separate yes, only a line in
  your report; a new token is still proposed. A part no page uses gets none, even when the `check` tool asks.
- **What the project already shows people is followed.** When two pieces disagree, or one leaves the system with no
  reason recorded, name them. Before changing one, or a library part other pages use, say what it would touch and ask.

**Great:** a stock-taking app for a cold store, used in gloves. The gloves decide the button, made first: how big,
how far apart, how a press shows to a thumb that can't feel it land. Each is kept with its reason. The quantity
field takes all three and keeps its arrow keys. The delivery card takes none: nothing on it is pressed. The
library's divider is left alone: gloves change nothing there. Later the shelf picker has one open question, how to
show a full shelf. Another product's use decides otherwise.

**A miss:** the brand's color on everyone's button. Or thirty parts restyled for a page that uses four, one value
typed into each, and a picker the arrow keys no longer open.

## Build the page

- **Every part is one of the page's [pieces](#the-pieces-a-page-needs).** On a surface of its own a piece still
  paints with the page's variables, so choose the variant that reads there.
- **Expressive zones as a few signature components:** what iconically marks the aesthetic (a window frame, a stepped
  border, a scanline hero) as two to four components, kept apart from the library's own files, each named for what
  it is (`WindowFrame`, not `Vaporwave1`) and built from the theme's tokens. Put them where the medium and sector
  entries say the aesthetic speaks. Look up each effect by name with the `knowledge-search` tool (`kind: ux`, "deco
  sunburst", "vapor sun grid"): the entries hold the defects that recur in them.
- **One route or page** using them, with realistic content from the brief: real labels, plausible numbers, a
  long name and an empty case where the page shows data. Follow `design/` (from `design-package`) when the
  repo has one: its stories are what the page must do.
- Use tokens for every colour [rule: off-system-colour], space [rule: off-system-spacing] and type value
  [rule: off-system-type]; only resets and keywords (`0`, `none`, `auto`, `inherit`, `currentColor`,
  `transparent`) are exempt. Set text sizes in relative units from the type scale [rule: text-size-relative].
- Let long, empty, translated and right-to-left content fit [rule: content-fits]. Give motion that moves things
  a reduced-motion version [rule: motion-reduced]. Keep rotations and corner shapes within the expression sets
  [rule: expression-value-in-set].
- Keep text readable [rule: text-contrast-minimum] [rule: line-length-maximum], controls usable
  [rule: touch-target-minimum] and component edges visible [rule: non-text-contrast-minimum]. Read the values
  from the rules; never type them.
- Build every state: where the page shows data, empty, loading and error as well as the full case, with a way
  to open each in the dev server (a query parameter, say) so it can be checked.
- Start at the narrow canvas and adapt outward; switch navigation to its narrow pattern on a phone rather than
  squeezing the wide one.
- Build the choices `design/reasons.md` records, and no named default it gives no reason for.
- At the top of the page file, a comment naming the knowledge entries used, by kind and id (medium `web`,
  aesthetic `vaporwave`, sector `finance`), and the colour reason.

## Icons and shared links

When a site is going out, say which of these it lacks; the [social image skill](../design-social-image/site-identity.md)
draws them. Wiring them in:

- **Use the way the project already does it,** and its framework's own place: find out whether files in a set folder
  become tags by themselves, and where the public address is set. In plain HTML every page carries the tags:

  ```html
  <link rel="icon" href="/favicon.ico" sizes="32x32" />
  <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
  <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
  <link rel="manifest" href="/site.webmanifest" />
  ```

  The manifest names the site and lists `icon-192.png` and `icon-512.png`, each once with `"purpose": "any"` and once with
  `"purpose": "maskable"`.

- **Each page shares as itself:** its own title, description, address and picture, from the same values the page already
  uses, with the tags the `site-identity` medium lists. A page behind a sign-in says what it holds without giving it away.
- **Check them** with the `check` tool, `rules: ["pages-share-well"]` [rule: pages-share-well], and in a framework the
  running pages in `pages`, the built site rather than the dev server. It reads each page as it is sent, before any script
  runs, as a chat app does, and names the tag to fix. It doesn't open the picture: open its address yourself.

## A sketch says it is one

At `sketch` stakes build only what the thing uses: one mode, no dark palette offered, only the signature pieces
and states it really has. A later session must not copy those shortcuts as the house style. Open each code file
you create with a short comment naming the level ("Sketch: a prototype, not the house style"), and put a short, specific comment
at each known gap, where it is: `Sketch gap: focus style left at the browser's default`. Readable contrast, a
visible focus and labeled controls are met, not marked, and no comment calls a gap fine. When the stakes rise,
the core says what becomes of these comments.

## Run it and check it

Start the project's dev server (its `dev` script) and open the page in your browser (the desktop app's
browser, Claude in Chrome, or a Playwright MCP server). At each of the medium's canvases (the medium entry lists
each with its width and height; a web page has widths only), plus widths between them, and in each theme, with
opened states (a menu, a drawer, a dialog) and the full height of the page. Size the browser's viewport to the
canvas's width and its height: a fixed canvas (a slide, a social image) is held at exactly that size, and the check's
`fits-the-canvas` reports content that scrolls or runs past it:

1. Run `node "${CLAUDE_PLUGIN_ROOT}/scripts/design-check.mjs"` (once a session is enough), read the file whose path it
   prints, and run its whole text in the page with the browser's JavaScript tool. Its value is the report: each
   finding names the rule, the element, what it saw and a fix.
   The check runs after the page has loaded, so it cannot see an error the page threw while loading: reload
   it with the browser's console open, read that for errors as well, and fix them. A chart with no marks in the report is the other sign of a script that failed.
2. Fix each finding with the smallest change that keeps the design, through the theme or the component, and
   run it again. Any finding means the page is not done, except `corner-fit`, which is advice: take it where the
   design has no reason for its corner, and say which you kept. Look at every `unverified` element by eye (text on an
   image or gradient); the check can't judge those.
3. Look at the page yourself too: the check doesn't see an aesthetic that fell flat, a part still in its stock look, an
   amount or error made harder to read, or a layout that only works at one width.

Then run the `verify` tool with the page's dev-server address in `pages` (`http://localhost:5173/pricing`), one
address for each state you can open by address. It measures the running page at every width and in every theme, the
same way each time. With no address it opens only the project's HTML files, which in a framework app is no page, or
an empty shell that passes. So read `coverage.rendered` in its result and count the page as checked only when its
address is listed there. An address that shows an error or a sign-in page is measured as readily as yours, so open
it yourself first.

With a system in `design/`, also run the `check` tool on the files you changed. Apply a finding's fix only when
the token it names fits the role, since a fix matches by value; otherwise choose among the tokens its message
names, or follow "No token fits the role". For a colour written into a CSS variable, the check reads the
variable's job from its name: when it says the variable is a token's own variable set or copied by hand, remove the
line and let the projected CSS in `design/css/` set it; when it says the name names no job, keep the name (a
library may need it) and point it at the token of the job it has. Findings come grouped by rule and file: an entry with a
`count` lists its `advice`, each message naming its tokens as `<token>`, and under it every place with its line,
the value found, the `tokens` to use there (in the message's order) and its `fix` when there is one. A finding alone
in its rule and file comes whole. Call the tool with `detail` "all" for every finding on its own and every file
read and skipped. A `token-variable-known` finding is a token name that does not exist:
pick the right token from the nearest it names or from the `context` tool, never by adding the name to the
code's own CSS. A `component-code-present` finding means the component entry points at code that is gone: tell
the developer rather than editing the entry. Fix what either tool finds and run it again. When
`verify` can't start a browser of its own, render the plan yourself: run the `check` tool with the same `pages`, open
each page its plan lists, read the file at the plan's `scriptFile`, run its whole text in each page, then its `run`
expression at each width, and call the `verify` tool with the same `pages` and every result as `evidence`. That
verdict is never `clean`, since Swash did not render the page: its findings count, and you tell the developer what
was not rendered by Swash. Never
switch a rule off or except a finding to clear it: a style or guard rule goes off (`off: <reason>` in
`design/rules/<id>.yaml`) only when the developer asks, with their reason, and a floor finding is never
excepted. A named default's finding is answered by another choice, or by a reason the brand, aesthetic, sector or
brief truly gives.

**Put the page where the person can mark it up.** With `design/` there, or once you have written
`design/reasons.md`, add each finished page to `pages` in `design/swash.json`: `{ "id": "home", "title": "Home
page", "url": "http://localhost:5173/" }` for a page a server serves, `"file": "index.html"` for a plain HTML
file, with the page's own `widths` if it needs them (`media` is set for the whole file, never inside a page). Then run the `board` tool with the dev server still running,
and offer `design/board/review.html` in one line: the person flips through every page there and pins notes. A
page it could not read comes back in `problems`: fix the address or start the server, and run it again.

With no browser, say plainly that nothing was rendered or checked, and which canvases and states the developer
should look at.

## Done when

- The page runs in the dev server and the design check reports no findings (a `corner-fit` kept on purpose aside) at every canvas and the widths between; with a system, the
  `check` tool reports none either, or each one left open has its reason.
- `design/reasons.md` was written before the page's first file, with each choice and its reason and every named
  default the page uses.
- The `verify` tool rendered the page at its dev-server address, and the report names that address.
- The page is listed in `pages` in `design/swash.json`, and your report gives the path of
  `design/board/review.html`.
- A theme the project already had is as it was, unless the person chose to change it.
- The theme holds the aesthetic's tokens with the colour reason stated. Unless the developer chose the library's
  look, each part the page uses is the product's own in every state, works from the keyboard (you tried it) and is
  in `design/components/`; no other part was restyled.
- Your final message starts by reading back the brief: read back the brief's goal, audience and each success outcome,
  one line each, and say for each how the result meets it, or that it was not checked (with what would check it).
- You report: what was built and where (theme, pieces made and reused, route), the entries used, the colour reason, the
  named defaults used and their reasons, the
  decisions followed by id, what you proposed in `design/work/` for the developer to accept, the findings fixed
  and those left open with their reasons, and the canvases, widths, themes and states you did not look at.

When the request started this stage as part of a run, go back to the plan in "Run the request" in the [start skill](../design-start/SKILL.md) when you finish.

If a tool this skill names is not offered, follow "The tools" in the [start skill](../design-start/SKILL.md).
