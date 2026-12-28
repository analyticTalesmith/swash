---
id: explainer-image
name: Explainer image
summary: A standalone picture that explains one thing (how a system works, what happens in order, what a thing is made of, what a handful of numbers say) and has to teach it without the page around it.
reading: studied
canvases:
  - { name: landscape, width: 1600, height: 900, fixed: true }
  - { name: square, width: 1200, height: 1200, fixed: true }
  - { name: tall, width: 720, height: 1280, fixed: true }
---

## How it is seen

An explainer image is lifted out of its page. It is posted, dropped into an article, a document or a deck, or sent on its own, and the caption and the words around it are often gone. The reader gives it more time than a feed gives a post: they look once to see if it is for them, then follow it to understand. They see it at a laptop's width, much smaller on a phone, or zoomed in on a figure they care about, so every part has to survive being small. It is not a slide (nobody speaks to it), not a feed post (it is studied, not glanced at) and not a figure inside a layout (that one is read with its page).

## Unit and success

**Unit:** the section, and its job is one beat: one question the reader has about the thing, answered in place and followed by the next. This is the design-thinking core (the plugin's `design-start/thinking.md`) for a picture that is studied, with the page around it gone, so the reading path is drawn, not assumed.

**Success:** a reader given a minute can say what the image shows and why it matters, can find the entry point and follow the path through the sections in order, and can read every label at the size it is shown. Example: an explainer of how a payment moves between banks has four sections (the buyer pays, the card network checks, the banks settle, the seller is paid), each titled with its question, joined by arrows that run one way.

**Fails when:** the parts are a wall of equal boxes with no reading path, or the image lists every part of the real system when the point needed four. Example: forty boxes of the same size and weight, a legend of eight colors, and a title that says "Payments".

## What it needs

One question answered, stated in the title as a claim or a plain question the image answers. A single entry point and a path from it that the eye follows without help: left to right, top to bottom or outward from a centre, never two competing starts. The form that fits the relationship: a diagram when parts connect, a process when order matters, an annotated illustration when a thing has named parts, an infographic when numbers carry the point. A line saying how to read it when the form is unfamiliar, a source and date when it states facts or figures, and everything labelled in place, so nobody has to match a letter in a key to a mark across the image unless the key is the only way.

Type sized for being shown small: about 24px and up on the landscape and square canvases, 20px and up on the tall one, with titles far larger. Marks with weight enough to hold up at half size. The same image in every canvas shape is a redesign of the layout, not a stretch: the flow turns, rows become columns, and the content stays the same.

## What fails

A title that names a topic and states nothing. A diagram that lists every part of the real system when the point needed four. Arrows that cross boxes, labels that sit on lines or on each other, and keys the reader has to carry across the image. Decoration that looks like data, such as a chart whose bars are not to scale because a motif fits better, or an icon that stands for a number it does not match. Numbers that differ between the picture and its labels. Colour that carries the meaning alone. Text too small to read at the size the image is actually shown. An aesthetic so heavy that the reader cannot tell the figure from the ornament.

## How to make it

1. State the question and the answer in a sentence before drawing: what the reader should be able to say after a minute. If that sentence is two ideas, make two images.
2. Choose the form from the reader's question:
   - how does it work, or how are these related: a **diagram**, boxes for the parts and connectors for what passes between them, one direction of flow, parts that belong together grouped;
   - what happens, in what order, and where does it branch: a **process**, numbered steps along one path, decisions drawn as decisions, a clear start and a clear end;
   - what is it made of, or what are its parts called: an **annotated illustration**, the thing drawn once and large, with numbered or lettered callouts joined to it by short leaders and their words set outside the drawing;
   - how much, how many, which is more or how has it moved: an **infographic**, one dominant figure that carries the finding, a headline that states it, a few supporting figures at most, and the numbers written beside their marks.
3. Plan for all three canvases from the start: the landscape reads in rows, the square in a grid or a ring, the tall in a single column with the flow running down. Keep the content and the labels' words the same in each, and let the arrangement change.
4. Build it as one SVG whose size is the canvas, and tag its parts as the figure rules read them: keys, series, connectors, boxes, labels and the data the marks draw. Size every mark from the data; never nudge one by eye.
5. Give it a quiet frame: a title and its sentence of how to read the image at the top, the figure, then the source and any note at the bottom, with margins that stay clear at a crop.
6. Export it as an SVG and a PNG, and give alt text that states the finding and, for an infographic, the values in words.

## Bringing in an aesthetic and a sector

The image keeps its form in any aesthetic: a reader must still find the entry, follow the path and read every label. The aesthetic shapes how the picture is drawn; it does not decide what is drawn or in what order.

An aesthetic usually lands in:

- the ground: paper, texture, a pattern or a tint under everything;
- the line: its weight, its corners, whether it is ruled, brushed, cut or inked, and how boxes, arrows and leaders are drawn;
- the shape vocabulary of the parts: rounded tiles, stamps, plates, cards, panels;
- the title lockup and one framing device, such as a border, a corner, a banner or a seal;
- the type of the title and the labels, one display voice and a plain companion for small text;
- the marks' surface (a fill, a hatch, a motif at the end of a bar) as long as its length and position still read the value;
- colour: the series and the emphasis, chosen for what each must do in this picture.

The sector's protected zones here are the numbers and the words that make claims: values, units, dates, the source line, and anything a reader might act on, such as a dose, a rate or a safety step. Set them plainly, high in contrast, with the aesthetic kept off the glyphs and out from behind them. Then take the aesthetic to the level the sector allows:

- **A touch:** the ground, the title and the accent colour; the figure is plain. This is right where the claims carry weight.
- **Themed:** the whole image wears the aesthetic, with its line, shapes and ornament on every part, while the order, the scale and the labels stay exactly as a plain version would have them. This is the usual level.
- **Immersive:** the image is itself the experience, as in entertainment or a brand's own story. Even then, the figure's marks stay to scale and its labels readable.

Restyle without changing meaning: the aesthetic never changes the baseline, the scale, which mark stands for which row, or which way the flow runs.
