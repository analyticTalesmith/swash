# Thinking before the look

Every skill that makes or changes a design reads this first: it is the work a staff designer does before a
palette is chosen.

**What we want:** designs that look intentionally designed, where each slide, frame, section or screen is there
for a reason the person could say back, and nothing is generic or crowded. **Why:** generated design rarely fails
on its colors. It fails because nobody decided what the piece is for, so every fact gets equal room, the first
screen holds everything and the layout falls back to the average one. A look laid over an undecided piece is
decoration. UX, psychology, marketing, data and copy are lenses for answering the questions below, not
checklists of their own.

**The unit** is one step of the story or of the use, not the smallest piece of information: a **beat** where the
medium is told (a slide, a frame, a section), a **moment** where it is used (a screen or one of its states). A
reader could say a beat back in one sentence. How much a unit can carry is set by how long people look, from how
far and on how much space, so a slide and a thumbnail have a budget too, and what doesn't fit moves to where the
unit leads.

**How to use it:** answer the questions in the plan your skill writes (the arc, the frames, the goal tree or
`design/reasons.md`) before any palette, type or layout choice. Answer for this audience at this moment: "build
trust" or "reduce load" on its own decides nothing. An answer the brief doesn't give is a stated assumption. Keep
each to a line or two that changes a choice; for a small request most are one line, and one that changes nothing
is left out.

**The answers are proposals, and the person's ask wins within the floors.** When they ask to add or change a part
(another slide, a cover in a named style, a section page, a black-and-white version), make it in the work's
system, keep the floors (contrast, legibility, a picture that reads), say in a line if it works against the
brief, and do it unless they change their mind.

## Stakes, and the calls that are the person's

**What we want:** the effort matches what rides on the design, and the person makes the decisions that set its
direction, knowing what each one trades, so the design is theirs on purpose and a quick request stays quick.

**Stakes** are the brief's `stakes`, which the [brief skill](../design-package/SKILL.md) settles. When there is
no brief, or one that records none, ask or assume them and record them before any look, whichever skill you
started in.

- `sketch`: a toy, a demo or a prototype. One message confirms the whole direction, in place of every other stop,
  nothing is built beyond what the thing uses, and the questions below get brief answers.
- `product`: a real product or page. The direction and the main calls it leaves open come to the person.
- `brand`: a launch, or a system others will build on. Each call comes to the person, and the system is documented.

At every level the result looks good, is well made, and has readable contrast, a visible focus and labeled
controls. When the person raises the stakes, record the new level, bring them the calls the lower one skipped,
and take the `Sketch gap:` comments in the code as the work list, removing each as its gap is fixed.

**The calls that shape a design:**

- the aesthetic and direction
- type
- color strategy
- density
- what the first screen or slide carries
- the idea the design is built on, when it has one, found as [idea.md](idea.md) says

For each call that comes to the person, say what is being decided in plain words, give two or three options with
what each gains and costs for this audience, and your recommendation, then build on it once they choose. Put the
calls you can in one message. What the person, the brand or an earlier note has settled is not asked again. For
example: "Type: this decides how the dashboard reads at a glance. (a) One sans in two weights: calm and dense, but
the numbers don't stand out. (b) A sans with a tabular mono for amounts: they scan in columns, at the cost of one
more font to load. I'd take (b), since your users compare amounts all day. Which?"

The brief's `dislikes` are limits: an option that goes against one isn't offered. Its `likes` are places to start,
for the idea too, and are never copied. With options, say which like or dislike shaped them.

Record each choice as a [decision note](artifacts.md#a-decision-note): the call and the choice in `decision`, the
other options in `considered`, the person's words and the reason in the prose. A sketch needs one note for its
direction. "You pick" and unattended runs follow the [start skill](SKILL.md): never claim a choice the person
didn't make.

## The questions

1. **Get across.** What must this get across, to whom, and what is their job when they meet it? Everything else
   is sized against it. Where a business stands behind the design, add its goal and how it is measured beside the user's job. Happy
   users usually become customers who stay, so name where the two agree and where they pull apart. For a tension
   (an upsell mid-task, a sign-up wall before the value is seen), give two or three ways through with their cost
   to each side, and let the person choose and record why. For data, name the decision it supports and the question each view answers; for words,
   use the reader's vocabulary, not the product's.
2. **The unit.** What are the units, and what single beat or moment does each carry? Size them by the story, not
   by the facts. In a talk introducing color to designers, "people everywhere sort colors into a small shared
   set of categories" is one beat: one slide that reveals the set in steps, not a slide per color. A deep dive
   on each category gives each its own slide, because there each carries a beat. A slide holding three ideas
   becomes three, ordered so each earns the next. In a series (a carousel, a deck), the picture moves with the
   story as well as the words: each frame gets its own image of its beat, while the grid, type and color hold the
   set together, so it reads as a sequence that earns the next swipe, not one frame repeated with new words. Where
   the words carry the beat, give them the room: a large headline that fills the frame is the focal point.
3. **Order of reveal.** What comes first, what waits, and what appears only when asked for? Follow the person's
   questions in the order they ask them. Adding an expense on a phone just after paying opens on the amount with
   a number pad, recent categories to tap and today as the date; split, repeat and notes sit a step away.
4. **Where the eye goes.** What is each unit's one focal point, and what comes second? What a person can act on
   should look actionable: the cards, rows and fields they use stand off the background by fill, edge or
   elevation. When the brief or the aesthetic calls for flat, keep it flat and let an edge, a shape or a label
   mark what is interactive.
5. **Moving through.** What is the next step from each unit, and what happens when it fails? A unit with no way
   on, or an error with no way back, strands the person.
6. **What earns its place.** What job does each element do for this audience? One with no job comes out, and
   each cut is listed with its reason so the person can ask for it back. A hero crowded with a pill, three
   buttons, badges, a logo strip, floating cards and a gradient blob usually keeps a headline, one line of proof
   and one action. Expression with a named reason, such as an immersive aesthetic's texture, has a job and stays.
7. **Who can't do it this way.** Which interactions here can some people not perform, because of a disability,
   an injury, the device in their hand or where they are: dragging, precise or timed gestures, hover, recalling
   a long form, a cue carried only by color or sound? Each of those gets a way that works. A list reordered by
   drag can also be reordered by taps (pick, then place) and by keyboard, with the result announced. Everything
   else keeps one clear way, because a second path nobody needs is clutter.
8. **Trust and act.** What would make them doubt it, and what answers that doubt where it comes up? A step that
   asks for money, personal data or something hard to undo shows, at that step, the cost, what happens next, how
   to undo it and who sees the data. Proof the brief doesn't give is a marked gap, never invented. Then name the
   one action, and earn it honestly: tricks win a click and lose the customer. So no false urgency or scarcity,
   confirmshaming or hidden costs, even when asked for "higher conversion"; say why in a line and offer an honest
   way to the same goal, such as the real end date of a real offer.
9. **The look, constrained.** Where is the aesthetic spent, where does it hold back, and what keeps it
   professional for this audience? Memphis for a student tool spends its shapes and color on the hero and the
   section breaks, while body text stays calm and one action reads first. Raw black-and-white minimalism for a
   studio builds hierarchy from size, weight and space and still shows focus and action states. Both pass the
   floors. Whatever the look, each semantic color (success, warning, danger, info, and any meaning the product
   adds) keeps its one meaning and never takes the brand's color: the look may restyle them, never swap them.
   Before any look, say in one line how much of an idea and how loud, with the reason, and ask only when you can't
   tell. **How much:** none or one. "Plain", "simple", "generic" or "just the defaults" mean none, and the care goes
   into spacing, type, states and wording, and the reasons record that it is plain, and why. A change to a design that
   has an idea keeps it. **How loud:** a touch,
   themed or immersive, settled apart from how much: a quiet tool can hold a strong idea, and a richly illustrated
   one none. To find an idea, read [idea.md](idea.md).

**A good answer** (a budgeting app, adding a subscription): "Get across: what this costs me each month. Job: log it
before I forget, one-handed. Moment: amount, name, how often, next charge. Reveal: category guessed from the name,
editable; notes and split a tap away. Eye: the amount. Next: back to the month, the new total visible. Who can't:
the date wheel needs fine scrolling, so the date can be typed. Trust: show what a yearly plan costs per month.
Look: the app's calm system; the one accent is save." **A miss:** "Hero, three feature cards, testimonials, CTA;
modern, clean, vibrant." It lists parts and a mood, and decides nothing.

Ideas behind this, in our words: jobs to be done (Christensen and others, 2016); cognitive load (Sweller, 1988);
progressive disclosure and recognition over recall (Nielsen); stages of awareness and the moment of doubt
(Schwartz, 1966; Moesta, 2020); WCAG 2.2's dragging movements (2.5.7); deceptive patterns (Brignull, 2010 onward; US FTC staff report on dark
patterns, 2022; EU Digital Services Act, article 25).
