# Tagging an SVG figure so it can be checked

The markup the figure rules read ([rule: figure-key-matches-marks], [rule: figure-labels-clear],
[rule: figure-connectors-clear], [rule: figure-values-match-data]). The `design-explainer` skill links here. A page
with no tagged figure is not affected, so tag every figure that has a key, labels, connectors or values.

Why attributes and not a separate file: the tags and the data travel inside the exported SVG, so the image can be
checked wherever it ends up, and the check reads what the browser draws rather than what the code meant.

## The figure and its data

Write every attribute with a value (`data-connector=""`, `<metadata data-figure-data="">`): the exported SVG is XML, and
a bare attribute makes the file fail to open.

- The root: `<svg data-figure="<id>" data-canvas="<canvas name>" width="<canvas width>" height="<canvas height>" viewBox="0 0 <w> <h>">`.
  The width and height are the canvas in pixels. One `<svg>` per canvas, each with its own `data-figure` id.
- The data the figure was given, as JSON in a `<metadata data-figure-data>` element inside the root:
  `{"rows":[{"id":"mon","value":12}],"encodes":"width"}`. A row is one thing drawn (a bar, a point, a total) with the
  number as written in the source. `encodes` says how marks show a value from zero: `width` or `height` (a bar's
  length), or `count` with `"each": 10` (so many marks, each standing for that much). Leave `encodes` out when the
  marks show values by position or colour; the labels are still checked. Where the figure shows no data (a
  process diagram), leave the block out.

## Marks, keys and labels

- `data-datum="<row id>"` on each mark that draws a row. Every row has a mark, and every such mark names a row.
- `data-series="<series id>"` on each mark that belongs to a series. `data-key="<series id>"` on that series' swatch
  in the key. A swatch is painted exactly as its marks (fill and stroke), and two entries are never painted alike.
  A figure labelled directly, with no key, has no `data-key` and needs no series.
- `data-label-for="<row id or box id>"` on a text that names or values one mark. Such a text may sit on its own mark
  and on nothing else; every other text stays clear of every mark and of the other texts, and inside the figure.
  A label that is only a number, with a unit or a suffix, is checked against its row to the digits it shows (`1.2k`,
  `38%`, `-5`, `1,200`); a name with a word in it (`Route 3`) is not. Write a quantity in words (`1.2 million`) as `1.2m`.
  A row of value 0 is drawn as a mark with a visible length, or labelled and left out of the data.
- Two key entries that differ only in shape read as alike to the check; vary the fill or pattern too.
- Use one `<text>` per label, set with `text-anchor` and `y`; a label that wraps is separate `<text>` lines.

## Boxes and connectors

- Tag only the boxes a connector joins or a label names, never a lane, panel or frame that holds others: a tagged
  container makes every connector and label inside it look like a crossing. A circle's box is its bounding square.
- `data-node="<id>"` on each box of a diagram or process (a `<rect>`, `<circle>` or `<ellipse>`). The words in a box
  are a `<text data-label-for="<id>">`.
- `data-connector="" data-from="<node id>" data-to="<node id>"` on each line or path that joins two boxes. It is sampled
  along its length, and a point well inside any other box is a crossing. Route around the box instead.

## The image says what it is

- `role="img"` on the root, with a `<title>` (the finding or question) and a `<desc>` (the finding in two sentences
  and, for an infographic, the values in words), first inside the root. That is the alt text.
- Text takes its colour from CSS `color`, not from `fill`: set `color` on the root and `text { fill: currentColor }`, so the contrast
  check reads the real colour. Give the root a solid `background` colour for the same reason; gradients and patterns
  go on top of it as shapes.
- Styles the image needs live in the root's own `<style>`, and a font in `@font-face` with the data inline, so the
  exported SVG looks the same alone.
