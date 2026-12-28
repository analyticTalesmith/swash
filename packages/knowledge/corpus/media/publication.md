---
id: publication
name: Publication
summary: A specification, user guide, manual, mini textbook or lesson series that people read through, look things up in, study and print, long enough to need parts, a way to find a place and a page built for paper.
reading: studied
keywords: [specification, spec, user guide, guide, manual, textbook, mini textbook, course, micro-course, lesson, lessons, tutorial, book, ebook, print, booklet, chapters, appendix, index, publication]
canvases:
  - { name: trim-6x9, width: 576, height: 864, fixed: true }
  - { name: a5, width: 559, height: 794, fixed: true }
---

## How it is seen

A publication is kept, not glanced at. Someone reads the first chapters in order to get started, comes back months later for one command or one rule, works through a lesson with a pencil, or prints it and carries it about. So one work is met four ways: read through, looked up in, studied and held on paper. It is longer than a report: a report is read once by someone deciding, while a publication is read by someone doing, and it has to work on the hundredth visit as well as the first. It is seen as a PDF on a laptop or a tablet, as a web version, and as printed pages, and the print is the strictest of the three, so the page is designed for it first.

## Unit and success

**Unit:** the spread (two facing pages), and its job is one idea or one step, with what it needs beside it. A chapter is a run of such beats that ends where the reader can do or say something they could not before. This is the design-thinking core (the plugin's `design-start/thinking.md`) for a work that is read through and used again: the order follows the reader's path, and each page says where it sits in the whole.

**Success:** a new reader can open the work and be doing the thing within the first few pages; a returning reader finds the page they want from the contents, the running head or the index in under a minute; and a learner finishes a chapter able to check, alone, that they understood it. Example: a guide to a command-line tool opens with a two-page crash course that gets the tool running, follows with tasks in the order a new user meets them, puts a pitfall box beside the one option that deletes data, and ends with a reference part and an index of commands that someone can open at random and still know where they are.

**Fails when:** it reads as a long web page saved as a PDF: the reader has to read everything to find anything, boxes repeat on every page whatever they say, a heading sits alone at a page foot, and nothing says what to do next. Example: a manual in which every page carries a blue "Note" box, the reference is mixed into the tutorial, and the only way to find a command again is to search.

## What it needs

**A reading order that follows the reader's path.** Orientation first (what this is, who it is for, how to use the book), then a crash course that gets the reader working, then the tasks or ideas in the order they meet them, then reference at the back (appendices, glossary, index). What is looked up lives in the reference part, not in the chapters read in order. Numbered headings, a contents list and a running head (the chapter or part at the top of each page) let a reader see where they are.

**A page's beats.** A spread carries one idea or one step. A figure sits by the sentence that points at it, and a heading never ends a page alone.

**Callouts with one job each.** Keep a small fixed set, name each for what it does, and make each tell apart from the others by its label and its shape, not by color alone, so it still reads when printed in black. A starting set:

- **Key idea:** the one thing to keep from this section.
- **Pitfall:** where people go wrong, and how to tell they have.
- **Runbook:** steps to follow under pressure, short enough to follow while worried.
- **Template:** something to copy and fill in.
- **Scenario:** a worked case with real numbers or names.

A box with no job is body text. A page where boxes outnumber sentences has lost its thread.

**Learning built in.** A chapter or lesson that teaches ends with a self-check, with the answers set apart (turned over, in the back or in a closed box) so reading the questions does not give them away, and with a short "go deeper" list that says why each source is worth the reader's time.

**Sources and an index.** Anything that is not the author's own is cited where it appears. A work of more than a few chapters has an index of the terms a reader would look for, listed by subject and not by every word, with the page of each.

**Print.** A trim that suits the hand (a small book size such as 6 × 9 in, or A5) or the paper the person names; an inner margin wide enough to survive binding; a serif made for long reading, with a plain companion for code and labels; an ink palette of grays and one dark that holds when printed in black only, with body text that still passes the contrast floor.

## How it opens

How a publication opens is decided from the brief, and the plan says which and why, so the person can ask for another.

- **Straight in:** a title block (title, what it is, version or date, who it is from) and a short lede, with the content starting on the same page. Right for a specification, a how-to or an internal manual read on screen: the reader came for the content, and a cover is one more page before it.
- **A header graphic:** one picture or plate above the title block that names the topic or sets its tone, then the content. Right for a guide shared as a link or a one-sitting explainer, where the first screen has to say what this is about.
- **Designed front matter:** a title page, contents when there are more than a handful of sections, and section or chapter openers that may each carry a graphic. Right for something handed out, printed, bound or kept: a course, a guide given away, a manual shipped in the box.

What decides it is how the work is met (opened in a browser, attached, printed, kept), whether it is read through or searched for one answer, whether it represents the brand to outsiders, its length and its stakes. Section openers earn a page once readers move through the work by its sections; a twelve-page spec doesn't need them, a six-lesson course handed out on paper usually does. Every graphic at the opening has a job (naming the topic, setting the tone, helping the reader find their way), and is drawn and looked at like any other picture.

Fails when: a spec read on screen opens on a full-page cover with a stock illustration, so engineers scroll past a page to reach the first requirement; or a printed course opens on a bare heading, so the handout looks like a printout of notes.

**What the person asks for wins, within the floors.** The opening above is a proposal. A person who asks for a cover in a style they name, a full-bleed or illustrated opener, a section page or a header graphic gets it, made in the work's existing system, with the contrast, legibility and a picture that reads kept. When the ask works against the brief, say so in a line, then make it.

**A printer-friendly black-and-white version** is its own build: no meaning carried by color alone (callouts keep labels and shapes, chart series differ by pattern, line or direct label), no large solid fills (a dark cover becomes type and rules on paper), grays that print evenly on a home printer, margins that survive binding, and a running head and page number on every page.

## What fails

A reading order that follows the author's notes, not the reader's. Reference material scattered through the tutorial. Callouts with no named job, or colored boxes told apart only by hue. A lesson with a conclusion and no way for the reader to test themselves. Claims with no source, or a "further reading" list with no word on why. An index of every word. A page size and margins chosen by the browser's default, a heading stranded at a page foot, a figure split across pages, a callout that runs over a page break.

## How to make it

1. Say who reads it and what they do with it (follow it to get started, look things up, learn from it, print it), and what the first ten minutes should leave them able to do. Then name the work's kind: a specification, a user guide, a manual, a mini textbook or a lesson series, and choose how it opens.
2. Plan the whole before any page: the parts and chapters in the reader's order, the crash course, the reference part, which callout kinds the work needs and the one job each does. A short plan the person can react to is cheaper than a typeset book.
3. Write each chapter as a run of beats, ending in a self-check and a "go deeper" list when it teaches. Cite as you go.
4. Settle the trim, the margins, the type and the grayscale palette before setting a page, and design the printed page first: the screen and web versions follow from it.
5. Build with what the person has installed. With a TeX engine on the machine, set it in LaTeX (a serif with fine type adjustments, callouts as named environments, an index, and imposition if they will print and fold it). Without one, write HTML with print CSS (`@page` size and margins, running heads and page numbers where the browser supports them, breaks that keep a heading with its text, callouts as named classes) and have the browser print it to PDF. Never make TeX a requirement. Keep the source beside the PDF so the work can be rebuilt.
6. Render the pages. Look at the first spread alone and at the whole work as a row of thumbnails, and fix a stranded heading, a split figure, a callout that runs over a page and a heading that wraps with one word on its last line. Print a page in black only and check that each callout can still be told apart.

## Bringing in an aesthetic and a sector

A publication keeps its reading order in any aesthetic: crash course first, reference last, one job to each callout. The aesthetic is the voice of the whole book, and it should hold across hundreds of pages without tiring the reader.

An aesthetic usually lands in:

- the title page, part openers and chapter openers, where a display face, a rule or one graphic can set the tone;
- the shape and label of each callout, so the set feels like one family;
- the display and heading type, with a calm serif or a plain companion for the body;
- the single accent color, used sparingly and always paired with a label or shape so it carries nothing alone.

The sector's protected zones here are the places a reader acts on what they read: commands, code, figures, units, dates, warnings and anything legal or regulated. They stay exact and plain, set in the companion face, in the same style each time. A touch is the title page and the callout frames; themed runs the aesthetic through the headings, openers and callouts; immersive shapes every page, and the body text, the contrast, the print trim and the reading order still hold.
