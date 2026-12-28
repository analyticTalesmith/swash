---
id: pictures
name: Pictures in a design
summary: How to choose, draw, find or hand over the pictures a slide, frame, section or screen needs, so each one is named at a glance at the size it is shown.
appliesTo:
  - picture
  - illustration
  - icon
  - drawing
  - svg
  - hero image
  - carousel frame picture
  - placeholder
  - art brief
---

A picture earns its place when a stranger can say what it is at a glance, at the size it is shown. A picture that
needs its caption to be understood is carrying nothing, and a rough one spends the viewer's trust in everything
around it. What Claude draws well is simple and geometric: type as the picture, shapes, patterns, diagrams and
data. A representational picture (a face, an animal, a room) drawn without looking usually comes out rough, so
the work below is mostly about choosing what to draw, looking at it, and knowing when to hand it over.

## Choose before drawing

Name the picture each beat needs, in a few words, before drawing any of them: "an alarm clock for the deadline",
"two bars, one twice the other, for the saving". Then pick an object whose meaning is in the object itself. An
alarm clock says time pressure to anyone; a lamp burning low says it only to someone who already knows the
story. When the beat is a state ("a tired brain"), choose a thing that holds the state on its own (a battery at
one bar) rather than a small change to a thing that is usually fine, and let the frame's words carry what the
picture cannot. Where several beats each need a picture, give each its own subject and hold the style the same, so
the set reads as one family and not one picture repeated.

## Look while drawing

A drawing is judged by looking, not by reading its code. Draw it, render it, open the render, and ask what a
stranger would call it. Do that at the size it is drawn and at the size it will be seen: a feed's thumbnail, a
slide from the back of a room, a section in a half-width view. Revise until the name comes quickly, and compare
the whole set side by side before keeping any of it. Check every element, not only the whole: in a painted
picture nothing is left flat, in a geometric one nothing is left loose.

Before looking, make sure the file is well formed: a broken SVG renders as a blank. The plugin's look step
(`${CLAUDE_PLUGIN_ROOT}/scripts/look.mjs`) checks that and then draws the picture with the person's own Chrome or Edge at every size it will be
shown, side by side and labeled on one PNG at real pixels: `node "${CLAUDE_PLUGIN_ROOT}/scripts/look.mjs" picture.svg --size desktop=1440x810 --size
phone=390x220 --size thumb=96x54`. Name several pictures to compare them, a row for each size. They stand on white; `--ground <color>` draws them on another. Choose the sizes from where the picture goes (a hero at desktop and phone
width, a section header in its band, a post's social card, a frame, a slide), and always add a thumbnail. Open the
PNG it prints, ask what a stranger would call each one, and ask of every element whether it is in the chosen
style. The look draws the picture as an image in the browser's default color scheme, so a dark variant, and anything the
picture loads from outside itself, is not shown; look at those inline in a page. A picture that no longer reads at the small size is simplified, not kept for its detail. Count the
rounds, and say in the final message how many each picture took and which still do not read.

Draw for the narrowest place the picture is shown. Text in a picture shrinks with it, so a picture that must hold
on a phone is drawn at a width where its words stay readable there, or gets a second arrangement with the same
words (a wide flow becomes a tall one). A small mark, such as a favicon, is looked at at its real size, 16 px.

## Build rich pictures by a method

A picture that takes texture or scatter (brushwork, grain, a field of marks, a starry sky) comes from a short
generator that lays elements by a rule, such as strokes that follow a flow field, a halo around each light, a
spacing that tightens near the horizon. Render, look, and change the rule, never the marks by hand: a rule is
what makes the second and third look cheap, and what lets the picture be redone in another size or palette. Keep
the generator beside the picture so it can be run again.

The chosen style holds in every element, not only the subject. In a painted picture nothing is left flat: a moon
drawn as a plain disc among brushed clouds reads as pasted on, so it is repainted in strokes after the first look
shows it. In a geometric picture, nothing is left loose. A set of pictures for one page (four section headers, a
run of frames) shares one rule or one generator and gives each its own subject, and is looked at side by side
before any is kept, so the set reads as a family and not as one picture repeated.

A character, such as a mascot or a person, is one definition: one set of parts and proportions, with each pose
only placing those parts. A set of poses made as separate drawings drifts into several characters. Flat
characters and simple people draw well; realistic hands, bodies and faces do not.

## Fit the weight to where it goes

A light picture can sit inline in the page. A picture that grows past about 100 KB of SVG, which texture usually
does, ships in the page as a rendered PNG at the sizes it is shown, with the SVG and its generator kept in the
design folder; say so in the final message. A heavy inline SVG slows the page and gives the reader nothing a
rendered image would not.

Where a picture must sit on both a light and a dark ground, it switches inside the one SVG with a
`prefers-color-scheme` media query, so a single file serves both. An animated picture is inline, or has a still
version: a bare `<img>` ignores `prefers-reduced-motion`, so motion could not stop for the people who ask it to.

## Use what exists when drawing won't do

The person's own assets come first: their logo, product shots, photos and illustrations, placed and cropped to the
beat. When there are none and the picture is something a set can supply (a common icon, a simple spot
illustration), an open-licensed icon or illustration set that the project adds itself comes next. Swash points to
such sets and ships none; the licence travels with the project, and the set is restyled to the brand (its stroke,
corner and color) so it does not read as a stock pack.

## Hand over what Claude can't make

A photograph, or an illustration with detail, such as a person, a place or a scene with depth, is not drawn
freehand. Leave a marked placeholder in its place (the artifact format says how to mark one) and write an art
brief: the subject, the composition, the crop and aspect, the color, and the style, with a reference for the mood
when there is one. The final message lists every placeholder, so none is shipped by accident, and names any picture
Claude drew but could not make read.

When Claude declines a picture (a likeness of a founder, a photograph, a real collage), what it offers in its place
is something it draws well and makes: a monogram, the product, an object or a place, never hands, bodies or
faces. A person who asked for a portrait is better served by a good monogram and a request for a photo than by a
poor face.

## Pictures that carry data

A chart, a diagram, a flowchart, a map, a timeline or an architecture picture is a picture whose job is
information: it answers a question the reader has, and its marks are sized from the data. Before drawing one,
write the reader's question ("what happens when a payment fails?") and the one sentence they should be able to
say afterwards. That sentence is the test: show the finished picture, without its caption, to a fresh reader for
the time a real one would give it, and ask what it says. If their sentence differs from yours, the picture
failed, however good it looks. One question makes one picture; two questions make two.

Drawing is looked at, and a script checks what the eye misses: that labels and arrows do not collide, that text
keeps its contrast over the pixels really under it, and the computed geometry (gears that mesh, true isometric
angles, a dimension line as long as the part it measures). The figures skill's tagged checks cover the first two
for an SVG figure; for the third, write the few lines of arithmetic and run them.

A style's ornaments on an information picture carry meaning or stay out of the way. Shapes on a chart that stand
for nothing read as clutter, and a reader who calls them that is right. The style dresses the marks, and never
changes order, scale, baseline or what a mark means. The craft is in the figures skill and the `explainer-image`
medium; this is the reason behind it.

## Why information pictures work or fail

- **Working memory is small.** A reader holds a handful of things at once. Fifteen equal boxes, or a key to carry
  across the picture, spend that on decoding instead of understanding. Group into a few chunks, put names on the
  marks, and show the parts the point needs, not all forty.
- **The eye goes to difference first.** Size, position, color, contrast and motion register before any word is
  read, so the loudest mark must be the point. If the biggest, brightest thing is decoration, the reader learns
  the wrong lesson before reading.
- **Things that are near, alike, enclosed or joined read as one group.** Use that on purpose: nearness and
  enclosure make groups, connection makes a flow. An accidental alignment or a stray shared color makes a
  relationship that is not there.
- **A label beside its mark is read as one thing;** a label in a key across the page is a memory task.
- **The eye needs one place to start and one way to go.** Two competing starts, or arrows that double back, make
  the reader assemble the order themselves.
- **Detail is revealed in layers.** A big system is an overview first, then one part zoomed; each level stands on
  its own, and a second level is a second picture.
- **Familiar forms cost nothing; novel ones cost.** A bar chart, a timeline or a flowchart's diamond is read
  without instruction. An unusual form needs a reason and a line on how to read it.
- **Trust is easy to lose.** A bar not to scale, a cut baseline or a cause claimed from a trend, once caught,
  makes the reader doubt the rest.

