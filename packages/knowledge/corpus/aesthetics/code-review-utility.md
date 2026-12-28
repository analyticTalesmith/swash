---
id: code-review-utility
name: Code Review Utility
summary: "Paper-white boxes ruled in hairlines, monospace as a first-class citizen and colour that only ever means something, built for reading changes closely."
registers: [technical, functional, calm]
media: [app]
fit:
  sectors: [work-tools]
  mood: [focused, precise, terse, pragmatic]
  weight: light
lenses: []
colour:
  schemeTypes: [neutral-with-accent, dark-with-accent]
  temperature: cool; faintly blue-tinted greys around a white page
  intensity: muted structure, clear semantic colours, pale tints for changed lines
  inspirations: []
---

## Spirit

This is the look of software being read carefully. Its home is the review screen: a change request with its
discussion thread, a diff with green and red lines, a file tree, a list of commits and checks. People spend
hours here concentrating, so the screen shows a great deal and asks for nothing. It feels like a well-kept desk
in a quiet office: clean paper, sharp pencils, everything labelled.

It is a system more than a mood. Almost every choice is a convention that keeps a dense screen legible, and the
few things that look like motifs (the diff tint, the label pill, the inline code chip) are there because they
carry information. Colour is semantic first: if something is green, it was added, passed or merged; if red,
removed, failed or closed.

It is not a dark hacker terminal, and it is not a marketing page for a developer product. It does not perform.
Decorate it and it stops being trustworthy as a place to judge someone's work.

## Fit

- **How far to take it:**
  - **A touch:** borrow the diff tint to show what changed in any product (an edited contract, a revised plan),
    or the status label pill for states.
  - **Themed:** the full calm system: hairline boxes with header strips, dense rows, mono for identifiers,
    semantic colours, keyboard-visible focus.
  - **Immersive:** it does not get louder; it gets more complete. Light, dark and low-contrast dark themes, every
    state labelled, everything reachable from the keyboard.

## Colour

A pure white page with cool greys a whisper of blue, so it reads as clean paper for code. One blue marks
links, the primary action and focus; for a merge-style confirmation the primary can be green. A small,
disciplined set of semantic colours (green for added or success, red for removed or danger, amber for
attention, purple for merged) appears as text, icons and tinted pills, never as decoration. Changed
lines get pale full-row tints of green and red, with a stronger tint on the exact words that changed. Dark and
low-contrast dark themes keep the same roles on slate. A second brand accent, gradients and warm cream break it.

## Signature

- **Hairlines, not shadows.** Structure is a 1px cool-grey border. Boxes group things; a faint grey header
  strip with its own bottom border names the box; rows inside are split by hairlines. Shadows appear only on
  what truly floats: menus, popovers, dialogs.
- **The diff.** Line numbers in a muted mono gutter, full-width pale green and pale red rows, word-level
  highlights in a deeper tint. Colour as data.
- **Monospace as a surface.** File paths, commit hashes, branch names, code and numbers in a mono face, inline
  as a small chip on a faint grey tint. Mono is half of the typography, not an accent.
- **Small, plain type.** A neutral sans at a compact size, semibold for emphasis, sentence case everywhere,
  hierarchy from weight and contrast rather than size jumps.
- **Small corners.** A modest radius on buttons, inputs and boxes; never pills except for labels and counters.
- **Label pills.** Tiny rounded labels with a tinted fill and matching border, and counters beside tab names.
- **Status icons with words.** Open, Closed, Merged, Draft, Passing, Failing: always an icon and a word, never
  colour alone.
- **Dense, measured rhythm.** Tight rows on a small spacing unit; whitespace is measured, not generous. Empty
  space reads as an unfinished tool here.
- **Visible focus.** A clear blue ring on every control; the whole thing can be driven by keyboard.

## Neighbours

- **Data console:** also neutral and dense, but its world is forms, filters and tables of business data with
  white cards on grey; this one is document-like, reads text and code, and lives on hairline boxes and diffs.
- **Square enterprise:** square corners, stepped grey layers and one grotesque; code review is softer-cornered,
  white-paper and mono-heavy.
- **Hacker terminal:** dark, green-on-black and theatrical; code review is a calm, light reading room.
- **Neutral base:** an unopinionated scaffold; code review has strong opinions about semantics and mono.

## What success looks like

A reviewer can scan a long change, see at once what was added, removed and still open, and never wonders what
a colour means. The screen is full but feels calm. The cheap version uses colour for decoration (a purple
header, coloured cards), adds drop shadows to every box, or swaps mono out for the sans so identifiers blur
into prose.

## Vocabulary

code review, pull request, merge request, diff view, diff tints, version control UI, developer tool, dev tools,
issue tracker, CI checks, commit list, file tree, monospace, hairline borders, label pills, status labels,
git UI, engineering tool, technical documentation, dense, light theme developer UI
