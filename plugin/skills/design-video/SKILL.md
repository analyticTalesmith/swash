---
name: design-video
description: Use when a person wants a video, film, promo, tutorial, demo or animated loop. Plans it as a story, beats and resting frames the person can read, play, time and change, then animates the agreed plan and exports an MP4, or a looping GIF. Do not use it for a slide deck or for motion in a page's own interface.
---

# Video

**The goal:** a film the person has read, played and changed before it is made: its story, what each beat teaches,
each picture it rests on, how long and why, and what every move between them tells the viewer.

**Why:** changing an outline costs nothing; changing a finished film costs the film. A plan that
works as stills with plain cuts will work animated; one that doesn't won't be saved by motion.

**Think before the look:** read the [design-thinking core](../design-start/thinking.md) first. Then read the `video`
medium with the `knowledge-get` tool (`kind: medium`): what a beat, a frame and a move are, success, failure
and the floors.

Nothing is animated before the person has agreed to the plan, unless they asked for no stops; until then say these are
stills. **When a plan is already agreed,** skip the outline: draw any still it lacks, then go to
"Make the film".

## Outline first, then frames

Settle who watches, where and on what, what they should know or do at the end, and how long it may run. A fact you
weren't given (a count, a price, a claim, a screen of the product) is asked for, or marked in the frame's `needs`.

1. Write the plan with no pictures, run `check` and `board`, and give the person the outline in chat in their words: the
   story, the through line, each beat with its frames and seconds, the total, and the length they wanted when that
   differs. Never show field names or ids. Stop for their changes unless they asked for no stops.
2. Draw each frame as a finished still in the project's system or an aesthetic, looking as you draw (the `pictures`
   entry). Draw whatever a move will change as a part of its own (the water apart from the bottle, the lid apart from
   both), or the film starts with a redraw. Export them with
   `node "${CLAUDE_PLUGIN_ROOT}/scripts/export-image.mjs" index.html --shot <frame>=<W>x<H>#<frame> ... --out <folder> --name <name>`,
   read them in order as a stranger would, fix what doesn't tell the story, then run `check`, `verify` and `board`.

**A real screen of the product** is captured at rest (no focus ring) and shows the whole of the one thing the frame is
about, its text as easy to read as the film's own words on the device it will be watched on; crop or quiet the rest.
One that scrolls is captured at its full height, with a fixed bar apart so it can stay put. What will be typed or
change is drawn as its own part now, not faked later on a flat picture. Words in the capture go in `shows`, not `words`.

A change high up (the story, the through line, a beat) can make what is below it untrue: say what it touches and
change that alone. When the frames run past the wanted length, say which beat you would cut; don't speed everything up.

## The plan

`design/work/<id>/` holds `manifest.json` (stage `build`, medium `video`, the canvas), `plan.json`, which is the one
home of the film's order and times, and `index.html`, the stills and, once the plan is agreed, their moves.

```json
{
  "story": {
    "viewer": "who, where, on what",
    "goal": "what they know or do at the end",
    "about": "one sentence"
  },
  "through": "what carries from the first frame to the last",
  "length": 24,
  "beats": [
    { "id": "how", "name": "How", "learns": "what the viewer learns, and why it comes here" }
  ],
  "frames": [
    {
      "id": "fill",
      "beat": "how",
      "shows": "the picture in words",
      "words": ["Add tap water."],
      "rest": 1.7,
      "why": "why that long",
      "needs": "a fact or asset the person must give",
      "move": {
        "from": "pour",
        "stays": "the bottle",
        "changes": "the water climbs",
        "seconds": 0.8,
        "tells": "water does the rest"
      }
    }
  ]
}
```

`about` is also the video's title on the review page, so keep it that short. `length` is how long the person wants the whole film, moves included. `frames` are in
film order; `length`, `needs` and `move` are left out when there is none, and the first frame has no
move, except in a loop, where it moves from the last. `"out": true` keeps a frame the person left out. `words` are exactly the words the still shows.

`index.html` holds one `<section id="<frame>" data-swash-id="<frame>">` per frame at the canvas's size, and CSS that
shows the one the address names and all of them without one:
`body:has(.frame:target) .frame { display: none } body:has(.frame:target) .frame:target { display: block }`.
Give what carries across a move the same `data-swash-same="<name>"` in both frames.

## Make the film

Each move says what the plan's `changes` and `tells` say, and nothing else moves; the `video` entry says what a good
move and a good rest look like.

A move is CSS on the two frames it joins, in the same `index.html`. While a move plays, the arriving frame carries
`data-swash-from="<the frame before>"`, the leaving one `data-swash-to="<the frame after>"`, and both have `--move`, its
seconds in the plan. Write every time as a share of that, so a move the person retimes still holds:

```css
#fill[data-swash-from='pour'] .tap {
  animation: from-the-right calc(var(--move) * 0.3);
}
#pour[data-swash-to='fill'] .jug {
  animation: away calc(var(--move) * 0.2);
}
[data-swash-live] .stream {
  animation: runs 0.6s linear infinite;
}
```

- **The still is where a move lands.** An animation says only where a thing comes from (a `from` keyframe) or, on the
  leaving frame, where it goes (`to`).
- **What carries** (the same `data-swash-same` in both frames) goes from its old place and size to its new one without
  any CSS. A `transition` on it, under `data-swash-from`, sets its time and pace. It is scaled, so borders and huge
  outlines distort: animate the size of those yourself.
- **What leaves** is gone when the move starts unless the leaving frame animates it.
- **A rest that keeps moving,** when the entry says one may, is CSS under `data-swash-live`, which is there only while
  the film plays. In a loop its length goes into the film's a whole number of
  times.
- A move with no CSS and nothing carried plays as a cut, and so does every move for someone who asked for less motion.

Look at the moves as you make them:
`node "${CLAUDE_PLUGIN_ROOT}/scripts/export-video.mjs" index.html --size <W>x<H> --look --out <folder>` draws nine
moments of each move on one picture. Would a stranger say what `tells` says? Then run
`check`, `verify` and `board`: `check` reports words that leave before they can be read and answers "incomplete" until
`verify` has played the film for flashing.

**Export** what was asked for, at the canvas's size:
`node "${CLAUDE_PLUGIN_ROOT}/scripts/export-video.mjs" index.html --size <W>x<H> --out <folder>` writes the MP4 and a
cover still (`--cover <frame>` when another frame than the first makes the better one).

- `--gif <width>` writes a GIF instead, for a loop, and its still. Keep it short. A GIF
  can't be paused, so a page shows the still and swaps the GIF in when asked.
- `--sound <file>` lays the person's own music or voice under it. Swash makes neither. When someone speaks, write the
  words as captions in a `.vtt` file beside the film, timed to the sound.
- Another shape (square, tall) is the page laid out again by its own media queries, not a crop. Look at its stills.
- It says which program made the file: ffmpeg when installed, otherwise the browser, which can drop a few pictures. A
  GIF and sound need ffmpeg. Pass that on; don't install it.

Give the person the files, the film's length and what made it. A page that holds the film shows its still until asked,
lets it be paused and has its words as text.

## What comes back

On the review page the person plays the film, changes times, order and what is left out without you, and notes frames,
moves or the story. In `design/feedback/inbox/notes-<stamp>.json`:

- `timing` gives an artifact's frames in the person's order with their `rest` and `out`. Put that into `plan.json`
  first, then delete it from the inbox. A move whose `from` is no longer the frame before it plays as a cut: plan and make
  it again, or take it out.
- A note with `frame` or `move` is feedback on those frames: keep it as a record targeting that `element`, or the two
  `elements` of the move, and change only what it points at, as the [revise skill](../design-revise/SKILL.md) says.

A new time or order needs no change to the moves. Export again.

When the request started this stage as part of a run, go back to the plan in "Run the request" in the [start skill](../design-start/SKILL.md) when you finish.
