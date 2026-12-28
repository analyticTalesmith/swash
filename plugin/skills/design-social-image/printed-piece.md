# Printed brand pieces

**The goal:** a piece ready to proof with a printer, that a stranger holding it can use and that is plainly the brand's.

**What to read:** the `printed-piece` medium with `knowledge-get`, [the core](../design-start/thinking.md) and this file. For
a small job (a card, a label) with a logo or brand to start from, skip the rest of the start skill: no system,
layouts or directions stage, and the brief is a few lines. From the [social image steps](SKILL.md) take only the reasons
note, the paper export and the final report.

## Settle first

- **Who holds it, when, and in what order they meet its faces,** with the one job of each (a box's inside too). Then the
  one fact someone must find in one look.
- **Its real size.** For a label, measure the container first: the height of its straight side and the distance around. A
  "3 by 4" label is 4 wide on a jar with 3 in of straight side. For a box, ask for the printer's or supplier's template;
  with none, use a simple box, write "Mockup on a simple box" beside the layout and say that it can't go to a cutter.
- **The facts only the maker has.** Ask once, in one list. What is missing becomes a gap at its real size that says what goes there.
- **The brand's other pieces and logo files,** and the idea, with the paper, finish, ink or cut that carries it and what
  that adds to the cost. When part of the mark changes from piece to piece (an hour, a number), one version stays the
  main mark, and a stranger can tell from the piece itself why it changed; where they can't, use the main one.

## Build it flat, at real size

One `design/work/<id>/` page for each piece (`medium` `printed-piece`, its `canvas` in the manifest), 96 px to the inch, type in
points: screen tokens give the colors and the typeface, and the piece's own size sets the type.

- **The layout** is a section marked `data-flat="<width>x<height>"` in inches, the extra past the cuts included. A card
  has one for each side; a box is one sheet with all its panels.
- **Each face** is an element marked `data-panel="front"` with its words inside and its own background color. Color runs
  on past the cut. A panel that will stand turned once folded is turned on the sheet: fold a scrap of paper to be sure.
  Glue flaps stay empty.
- **Cuts and folds** go in one SVG on top marked `data-dieline`: each cut `data-cut`, solid; each fold `data-fold`, dashed;
  and words that say which is which. A cut stops where a fold starts, since one along a fold takes the flap off. From a
  template, bring its lines over exactly.
- **Views by address:** on screen with the lines, so they can be checked; at `#art` without; in print only at `#proof`. For
  a card (a box has one section and `#art`):

  ```html
  <style>
    @page {
      size: 3.75in 2.25in;
      margin: 0;
    }
    section {
      width: 3.75in;
      height: 2.25in;
      position: relative;
      overflow: hidden;
      print-color-adjust: exact;
    }
    @media screen {
      section {
        display: none;
        zoom: min(1, 100vw / 360px, 100vh / 216px);
      }
      body:not(:has(:target)) #front,
      section:target,
      #art-front:target ~ #front,
      #art-back:target ~ #back {
        display: block;
      }
      body:has([id^='art']:target) [data-dieline] {
        display: none;
      }
    }
    @media print {
      body:not(:has(#proof:target)) [data-dieline] {
        display: none;
      }
    }
  </style>
  <i id="art-front"></i><i id="art-back"></i><i id="proof"></i>
  ```

- **One ink on colored board:** the board is not ink. Add an `#ink` view with the board's color gone and the art solid black,
  and print that PDF for the printer, with the ink's name. `#art` keeps the board, for the pictures.

## Check it

Run the quick check, at `#front` and again at `#back` for a card, and `verify`, which sees only the side shown first.
[rule: words-hold-on-paper] measures words against the cuts and folds, and type against what paper holds;
[rule: folds-stay-whole] finds a cut along a fold. They read live text only: look yourself at words drawn as shapes.

Then look at one side at its real size (`--scale 1`): what would a stranger find first, and how long does the one fact
take? Look again in gray (`filter: grayscale(1)`), and beside the brand's other pieces.

## Hand it over

- **The PDFs,** with `export-publication.mjs`: the art, and for anything cut or folded a second with `--fragment proof`.
  Read the page count and size each prints back against the piece's size plus the extra.
- **It as an object:** export the art (`--shot front=360x216#art-front --shot back=360x216#art-back --scale 3`, or
  `--shot art=<sheet width>x<sheet height>#art --scale 2`), copy [`as-object.html`](as-object.html) beside it, set the values at
  the top of its script (a card on a table, a label on a jar, a box) and export `--shot seen=1080x720`. Look for a
  face upside down, and a front that says nothing from a few steps away. Draw any other shape from its own art.
- **For the printer:** the finished and the sheet size, the paper, each special ink by its number, which PDF is which, and
  that the files are in screen colors, so a proof comes first.
- **Still open:** each gap and who fills it, that nothing was printed or folded, and, for food, cosmetics, medicine or
  toys, that someone who knows the rules must read it.
