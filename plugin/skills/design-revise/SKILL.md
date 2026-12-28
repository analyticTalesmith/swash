---
name: design-revise
description: Use when a person gives feedback on something already made, such as an artifact in design/work or a screen in the app, to keep each note as a file, change only what it points at, and show the change before and after; also to put a page back as it was in an earlier round. Do not use it for a new design or a change to the system itself.
---

# Revise

A note is one instruction about one thing. Keep it as a file, change only what it points at, and let the person decide when it is done. Notes are files in `design/feedback/`, in [the feedback format](formats.md); read it before writing the first one, since the checks refuse a note that breaks it.

**Think before the look:** read the [design-thinking core](../design-start/thinking.md) and the answers recorded for the piece (its `tree.yaml` or `design/reasons.md`) before changing it. A change that meets the note keeps each unit's beat, its one focal point and its one action; when it can't, say which it changes and ask.

## Write the note

- Write one note per instruction, as `design/feedback/<id>.md` with `status: open`, the date, and the person's words under `## Note` exactly as they gave them. A message with three requests is three notes.
- Point it at one target. For an artifact, the artifact's id and the element's `data-swash-id`; for a screen in the app, its route and a selector. Add the width and state they were looking at when you know them.
- When the person points at something vaguely ("the top bit", "this colour"), ask which element they mean, or name the element you think they mean and ask them to confirm, before writing the target. Never widen a note to the whole page to be safe.
- When the target has no mark, add a `data-swash-id` to it first and say so; when it cannot be found at all, say so rather than guess.
- To let the person point at parts themselves, run the `board` tool and give them the path of the artifact's review copy, `design/board/review/<artifact>.html`, to open in their browser. They pin notes on one part, several parts, a box in a part or words they select, and press Save notes, which saves a file in `design/feedback/inbox/` (or downloads it: ask where it went and move it there). For each note in an inbox file, write one feedback record: the target is the file's artifact with the note's `element`, `elements`, `quote` or `area` as given, the width is the note's width, the date is the day in `saved`, and the words are the note, kept exactly; split a note that holds several requests. Then delete the inbox file. The `check` tool reports any inbox file still waiting. If the person pastes text starting `Swash review notes for <artifact>` instead, each `[<what it points at> · <width> wide]` block is one note in the same way: ids joined by commas are several parts, `area <x> <y> <width> <height> in <part>` is a box, and quoted words `in <part>` are words.
- The review page, `design/board/review.html`, holds every listed page, the brand kit and the sets of options, so
  offer it (run the `board` tool) rather than one copy at a time, opened and listened to as "Showing options" in the
  [start skill](../design-start/SKILL.md) says. Sending from it writes one
  `design/feedback/inbox/notes-<stamp>.json`. Each note names what it is on:
  - `page`: the target is that `route` and the note's `selector`. A note on words, a box or several parts also has
    `quote`, `area` or `elements`: say which in the record's text.
  - `artifact`: the artifact's id with the note's `element`, `elements`, `quote` or `area`. When no element in the
    artifact carries that `data-swash-id`, `element` is only a description: add one to what `selector` finds.
  - `artifact` with no `element`, `quote` or `area` is about the whole of that option: put
    `data-swash-id="whole-option"` on its `body` and target that element.
  - `brandKit`: the target is `{ kit: <part> }`, the part found from the `selector` in
    `design/board/review/brand.kit.html`.
  - `page` with no `element`, `quote` or `area` is about the whole of that page or component, or about a moment of
    it: the target is that `route` with `selector: body`, and the record says it is about all of it. A `brandKit`
    note like that names no part: take the part its words are about, and ask if you cannot tell.

  A note with `request` asks for something to be made and is not a feedback record: see
  [Other ways to do a part](#other-ways-to-do-a-part) or
  [Sliders to play with](#sliders-to-play-with), which also covers `make-real`. Write one record per instruction for the rest, then delete
  the file. `answers` are what they said to your questions. `choices` is the option the person marked and `asks` is what they want done with a set: handle both as
  "Showing options" in the [start skill](../design-start/SKILL.md) says.

- Notes from the brand kit page, `design/board/kit.html`, arrive as `design/feedback/inbox/kit-<stamp>.json`. For each note, write one feedback record with the target `{ kit: <part> }`, the day in `saved`, and the person's words kept exactly under `## Note`, with the note's `tokens` and any `unsaved` moves listed below the words as what they were looking at. Change the tokens (or the component the part names) to meet the note, run the `project` tool to write the tokens' CSS and the `board` tool so the kit page shows the change, and delete the inbox file. Unsaved moves are values the person tried but did not save: use them as a hint of what they want, not as settled values.
- For notes imported from a file (comments, a list from a review), keep each one's words and make one note per instruction.

## Other ways to do a part

A `request` in the notes file names a part (`name` is what the person called it), a `count` (1 to 8), their words,
and `kind`: `other-ways` (do the part differently; no words means anything may change) or `add` (put something
there). The answer is a set of options they judge in place on the review page, the page as it is among them.

**Worth seeing** means each is a different answer to what the part is for (lead with the price, fold it into one
line, lay out what you get, compare it with buying refills), not one arrangement with other corners, shadows or
colors. All of them use the person's system, with words that are true; a new color or font appears only if they
asked for it. A person shown them should be able to say in a word how each differs. When a part can't change
alone, say what else moves.

- The part needs a `data-swash-id` in the page. When `element` is only a description of what `selector` finds, add
  one (`price`) to the page first. When the addition can't fit inside the part, the part is the box around it.
- Make each one as `design/work/<id>/`: a copy of the whole page as `index.html`, with only the part changed and
  its `data-swash-id` kept. Make the copy's relative addresses work from its folder (a page at the project's root
  needs `../../../` in front). Styles for a variation go in a `<style>` inside the part, each selector starting
  with `[data-swash-id="<part>"]`, so nothing else can change.
- Its `manifest.json` has `stage: build`, the medium, a canvas and `part`: `{ "page": "<id in swash.json>",
"element": "<part>", "name": "<name from the request>", "label": "B · Price first" }`, with `moves` saying in a
  few words what else had to change, if anything. The label says what that one tries. Letters start at B: the
  review page adds A itself, "As it is now" for what exists and, for a component still a mockup, the idea its mark
  names.
- For a page an app serves (`url` in `swash.json`), start from the drawn copy,
  `design/board/review/page.<id>.html`, without the review panel at its end, and change the app's code only for the
  one they choose. `check` has no file to compare these with, so compare them yourself.
- A component on the review page works the same way, its sample standing for the page: copy
  `design/components/<id>.html` (`part.page` is the component's id), and one script in it serves every way, since a
  variation may add none inside its part. A note on a component has the route `/design/components/<id>.html`.
- A part of an option or of the brand kit has no listed page: make new options that differ in that part.
- One at a time: say how many are coming (`tell-review` with `pieces`), then finish one, run the `board` and `check`
  tools (`check` reports a variation that reaches outside its part), look at it at a laptop and a phone width, and go
  on to the next. Each shows on the connected page as you finish it. Opened from disk, the page needs a reload: say so.

When they choose one, put that part into the page (its styles into the page's own style sheet), write the decision
note with the other ids in `considered`, and give every variation of the set that `decision`, which takes the set
off the review page. Keeping `original` is the same without the page change. Asked for more, keep the set and add to
it, under the next letters.

- A request made on a variation (its `artifact` is one) is about that page's part: add to the same set, starting
  from that variation.
- Variations are compared with the page as it is now. When you change the page elsewhere while a set is open, copy
  the page again for each and put its part back in.

## Sliders to play with

A `request` of kind `sliders` asks for sliders on a page, or on the part in `element`: the ones the person `named`, how many
`ideas` of yours beside them, and the `levels` of each. It costs one wait, now; moving them uses nothing. A page nobody asked about gets none.

**The goal:** the person discovers, explores and plays: they see options in the design and rapidly visualize variants of its
styling, often before they know what they want. Any request in their own words is fair, about one headline or the whole page.

**It works when** they see something they would not have asked for; the options truly differ and go as far as they asked; every
stop is a finished design, readable and usable on a laptop and a phone; only what they asked about changes; and it leads to
their next request. **It has failed when** they hunt for the difference, or every stop is one design with a number changed.

1. **Read the page's idea** (`design/reasons.md`, the brief, its files) and look at the page at laptop and phone width.
2. **Name each slider by what the person sees,** in their words where they gave some (`says`). At least half of your own ideas
   belong to this design and would mean nothing on another site.
3. **Ask of each: is halfway between two stops a real design?**
   - Yes (room, type size): `levels` that slide, `as` `size` or `color`.
     Text stays readable all the way: when it and what is behind it both change color, `switch` both, or they meet halfway and it fades.
   - No, but there is an order: `levels` with every change `as: switch`, so the page snaps to the nearer stop.
   - There is no order (five brand colors): `choices`.
   - The stops need a new layout, picture or pattern (minimalist to maximalist): sliders only adjust what is there. Say so, and
     offer whole versions to choose between, made as [other ways](#other-ways-to-do-a-part) with the part's mark on `body`.
     Never pass off a weak slider as what they asked for.
4. **Design every stop,** the page as it is among them. Move all that goes together: words on a ground that darkens change color
   with it. Name each in plain words ("Calm", "Loud"). Take values from the system's variables.
5. **Write `design/work/<page>/controls.json`** in [its format](formats.md#sliders), beside any sliders already there, with 6 to 12
   `combinations` that work and differ. Change nothing in the page; ask before adding a mark for what a selector can't reach.
6. **Check it:** `check` the design folder, then `verify` with the page's file in `paths`. Fix a level it names; don't hide it.
7. **Show it:** look at every stop, and between the stops of a slider that slides (no check does), run `board`, `tell-review`
   with `ready` naming the sliders ("Five sliders on Home"), and delete the notes file. From disk, ask the person to reload.

### Make the kept version real

A `request` of kind `make-real` is the version the person settled on: `sliders` says where each moved slider was, and every other
one was where it starts. Do it before anything else in the same file that changes that page or its sliders.

**The goal:** the project's own page looks like what they kept, at every width, and nobody could tell a slider was ever involved.

**It is right when:**

- The page's own files say it the way they say everything else: its styles, its system's variables, no leftover overrides.
  [The format](formats.md#where-the-sliders-were) says what a slider sets at a place, between two levels too.
- **The system and the other pages changed only on their word.** A slider moved this page alone, so a rule that other pages
  share is not the place for it. When it set a value the design system owns, ask first, in their words: "The louder green: just
  this page, or everywhere?" Until they answer, or when no one is there to, it is for this page.
- **You compared it with what they kept,** at the `width` in the request and at laptop and phone width: the review page with its
  sliders where they had them, against the page as it is now. Look at it before you change the page, since afterwards it is gone.
  Say any difference plainly ("The headline breaks onto three lines on a phone; in your version it was two"), and fix it or ask.
- **History holds it.** Keep their request as a record like any note, on the whole page (`selector: body`), with its `note` as the
  words, and run `board` before you change anything, as below.
- **The page starts there now.** Remove its `controls.json`, whose levels were drawn from how the page used to be, together with the
  notes file, once the page matches. Say that the sliders and their copies are gone and that they can ask for new ones.

When `check` says a slider "has changed since" or "is not a slider", what they saw can't be known from the file. Don't pick the
nearest: tell the person which one, show them the page, and ask them to choose again.

`sliders` on any other note is what they were looking at when they wrote it: "too loud" may be about the slider's Loud, not the
page. It asks for nothing by itself.

## Before you change anything

- Read the note and the target. Ask the `context` tool by the job for the component and tokens the target uses, and follow the decisions it returns.
- A page listed in `design/swash.json` keeps its own rounds: what the person saw, with its files, a picture at laptop and phone width and their notes, in `design/history/`. Write every note they have just given as a record first, then run the `board` tool before you change anything. That also writes each note's `design/feedback/<id>.before.html`, so copy nothing yourself. The review page shows the rounds under History, where it calls each a version.
- For a page an app serves (`url`), give its entry `sources`: the project's own files that make it (the route's component, what it imports, its styles), shared ones among them. List a file there and run `board` before you first change it. A round without sources holds pictures only and can't be brought back.
- The first time `design/history/` appears in a git project, suggest adding it to `.gitignore`, since pictures add up and it is their own record. Change `.gitignore` only when they say yes, and make no commit for it.
- For anything else, keep the copy yourself. An artifact: copy its `index.html` byte for byte to `design/feedback/<id>.before.html`. A screen you can't list in `pages` (it needs a login, say): copy the HTML file its route serves, and when a script fills that page, also save a screenshot at the note's width and state as `design/feedback/<id>.before.png` and compare the renders yourself after the change, since the `check` tool reads files only. Keep the first copy if the note goes round more than once.

## Go back to an earlier round

"Go back to round 2", "I liked version 2 better", or a note from the review page reading "Go back to version 2." (round and version are one number; it is a request, not a feedback record):

- Run the `board` tool with `restore: { "page": "<id>", "round": 2 }`. It keeps the page as it is now as a round first, so say that nothing is lost, and puts back that page's files.
- When the result has `restore.ask`, nothing was written: other pages use a file that would change. Tell the person which pages, in their words, ask whether those should go back too, and call again with `shared: "restore"` or `"keep"`. The tool sees only listed pages and HTML files, so for an app also search the code for what else imports those files and say so.
- `restore.system` names design system files that have changed since; they stay as they are, so say the page may not look just as it did.
- When the files can't bring the round back (a round with pictures only), rebuild from its picture and say it is a rebuild.
- Run the `check` tool, and say which round is on screen now and which one holds what they had before. When the request came in a notes file, delete that file.
- When the tool says it stopped part way, tell the person which files went back, then fix the cause and run it again.

## Change only the target

- Change the target element and what is inside it. Use the system's components and tokens, as the [build skill](../design-build/SKILL.md) says.
- If the note truly needs a change outside the target, such as a shared style, make the smallest one, and write why in the note's `outsideTarget`. Tell the person.
- A note that adds a part (a slide, a cover in a named style, a section page) targets where it goes; make it in the work's system and change nothing else. When it works against the brief, say so in a line and make it anyway.
- If the note conflicts with a floor rule or an accepted decision, do not quietly break it: say so, and offer what would meet both.
- Write what you changed under `## Change` in a few plain sentences, and set `status: changed`.

## Check and show

- Run the `validate-design` tool on the note, and the `check` tool: it reports a target that is gone and any change outside the target; fix those or explain them.
- Render the page and check it as the build skill says in "Run it and check it". For a screen in the app, give the `verify` tool its dev-server address in `pages`, since it can't find a page a framework serves by itself.
- Run the `board` tool, which puts the change on the connected review page.
- Show the person the page before and after at the note's width and state. For a listed page, the review page's History puts the two rounds side by side; otherwise open `design/feedback/<id>.before.html` and the artifact side by side, or give them both paths. Say in one line what changed.

## Accept or go again

- Set `status: accepted`, with the `accepted` date, only when the person says so in their own words. Never accept a note on your own judgment, on another agent's word, or because the checks pass.
- When the person says more ("closer, but"), add their words under `## Note` with the date, take out `## Change` (an open note has none), set `status: open`, and go again from "Before you change anything", so the version they are answering is kept.
- Never delete a note. Accepted notes are the record of why the design is the way it is.

If no person is there to answer, follow "When no person is there to answer" in the [start skill](../design-start/SKILL.md): leave notes `changed`, never `accepted`.

When the request started this stage as part of a run, go back to the plan in "Run the request" in the [start skill](../design-start/SKILL.md) when you finish.

If a tool this skill names is not offered, follow "The tools" in the [start skill](../design-start/SKILL.md).
