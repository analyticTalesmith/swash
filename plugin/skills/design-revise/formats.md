# A feedback note

One instruction about one thing, in the person's words, with what was done about it. The `validate-design` and
`check` tools read notes strictly, so a change can be compared with what was asked.

The file starts with front matter between two `---` lines, and takes only these fields:

| Field           | What it is for                                                                                 |
| --------------- | ---------------------------------------------------------------------------------------------- |
| `id`            | the file's name without `.md`: lower-case words joined by hyphens                              |
| `date`          | the day the person gave the note, `YYYY-MM-DD`                                                 |
| `status`        | `open`, then `changed` once you made the change, then `accepted` once the person said so       |
| `target`        | the one thing the note is about, in one of the forms below                                     |
| `width`         | optional: the width they were looking at, a whole number                                       |
| `state`         | optional: the state they were looking at                                                       |
| `outsideTarget` | optional: why something outside the target had to change too                                   |
| `accepted`      | the day they accepted it, `YYYY-MM-DD`; required on an accepted note, and refused on any other |

`target` takes one of these forms:

- `{ artifact: <id>, element: <data-swash-id> }` for one part of an artifact. Add `quote: <words>` for words in the
  part, or `area: { x, y, width, height }` for a box in it, in whole percentages of the part; not both.
- `{ artifact: <id>, elements: [<id>, <id>] }` for several parts, with no quote or area.
- `{ route: <address in the app>, selector: <CSS selector> }` for a screen in the app.
- `{ kit: <part> }` for a part of the brand kit page.

Then two sections. `Note` is required: the person's words. `Change` comes after it and says what you changed: left
out while the note is `open`, required once it is `changed` or `accepted`. By then a note on an artifact, or on a
route that is an HTML file in the project, also needs its copy from before the change beside it, `<id>.before.html` (for a listed page the `board` tool writes it).

An example, `design/feedback/device-shelf-larger.md`:

```markdown
---
id: device-shelf-larger
date: 2026-12-03
status: open
target: { route: /, selector: .shelf }
width: 390
---

## Note

On my phone the row of devices is the quietest thing in the top half. Make the labels the same size as the body
text.
```

## Sliders

`design/work/<page>/controls.json` declares the sliders of a page listed in `design/swash.json`; `<page>` is its id. It is data,
never code, and `check` refuses the file whole when anything in it is outside this format.

```json
{
  "page": "home",
  "controls": [
    {
      "id": "headline-size",
      "says": "How big the headline is",
      "levels": ["Small", "As it was", "Big"],
      "start": 1,
      "changes": [
        {
          "part": "[data-swash-id=headline]",
          "set": "font-size",
          "as": "size",
          "to": ["1.75rem", null, "clamp(3rem, 6vw, 5rem)"]
        },
        {
          "part": "[data-swash-id=headline]",
          "set": "line-height",
          "as": "size",
          "to": ["1.25", null, "1"]
        }
      ]
    },
    {
      "id": "what-first",
      "says": "What comes first",
      "choices": ["The words", "The photo"],
      "start": 0,
      "changes": [
        {
          "part": ".hero .picture",
          "set": "order",
          "as": "switch",
          "from": "48rem",
          "to": [null, "-1"]
        }
      ]
    }
  ],
  "combinations": [{ "headline-size": 2 }, { "headline-size": 0, "what-first": 1 }]
}
```

- `levels` (in order, on a slider) or `choices` (no order, as buttons): 2 to 7 names of up to 40 characters. `start` is the
  one the page is at now, counted from 0.
- Each change sets one property on one part: `part` is a plain CSS selector, `to` holds one value for each level. `null` keeps
  the page's own, and the value at `start` is always `null`.
- `as`: `size` and `color` blend between two levels; `switch` goes from one to the other. Choices only switch.
- `set` is a variable of the page (`--radius-card`) or one of these. Sizes: `font-size`, `font-weight`, `line-height`,
  `letter-spacing`, `word-spacing`, `opacity`, `zoom`, `border-width`, `border-radius`, the `gap`s,
  `padding-` with a side, `block` or `inline`, `margin-` with `top`, `bottom` or `block` (never plain `padding` or `margin`),
  `width`, `height` and their `min-` and `max-`. Colors: `color`, `background-color`, `border-color`, `fill`, `stroke`.
  Arrangement, which switches: `font-family`, `font-style`, `text-align`, `text-transform`, `text-wrap`, `border-style`,
  `box-shadow`, `background-size`, `background-position`, `object-fit`, `object-position`, `aspect-ratio`, `display`,
  `order`, and the `flex-`, `grid-`, `align-` and `justify-` properties that place things.
- Values are plain: numbers, words, colors and the functions `calc`, `clamp`, `min`, `max`, `var`, `minmax`, `repeat` and the color
  ones. No `url()`, quotes, `@`, braces, backslashes or `!important`.
- `from` (such as `48rem`) applies a change only on a screen at least that wide.
- `combinations`: 1 to 40, each naming the sliders that are not at their start. No two sliders set the same thing.

### Where the sliders were

A note from the review page carries `sliders` when any were moved. The page writes it; you only read it.

```json
{
  "page": "home",
  "route": "/index.html",
  "width": 1280,
  "note": "Make the page like this. How big the headline is: Between As it was and Big.",
  "request": { "kind": "make-real" },
  "sliders": [
    {
      "id": "headline-size",
      "says": "How big the headline is",
      "at": 1.5,
      "level": "Between As it was and Big",
      "made": "3f9c0a7be214"
    }
  ]
}
```

- `at` counts levels from 0. A whole number is that level: each change's value is `to[at]`, or the page's own for `null`.
- Between two levels, `size` is `calc((a) * (1 - share) + (b) * share)`, where `share` is what follows the point in `at` and a `null` is
  the page's own value; `color` is `color-mix(in oklab, a, b <share>%)`; `switch`, and what can't be blended, takes the nearer.
- `made` marks the slider as it was. `check` refuses a `make-real` whose slider has changed since or is gone.
