---
id: explainer-article
name: "Explainer Article"
summary: "A long page that teaches one idea through a sequence of figures, often ones the reader can change."
scope: pattern
appliesTo:
  - explainer
  - interactive article
  - visual essay
  - scrollytelling
  - tutorial with figures
  - explorable
requirements:
  - id: open-with-a-working-example
    rule: "Open with something the reader can see working or try, a toy, a striking example or a question, before any definition or summary."
    when: "The first screen of an explainer."
  - id: sentence-before-figure
    rule: "Introduce each figure with the sentence right before it, saying what to look at or do, such as 'drag the red point and watch the shadow:'. The figure follows at once, and the text after it says what the reader should have seen."
    when: "Every figure, animation or interactive in an explainer."
  - id: one-new-thing-per-figure
    rule: "Reuse the same scene from figure to figure and change one thing each time, fading what is already known, so the reader learns one idea per figure. Show simple versions before the real case, and put two methods side by side under one control to compare them."
    when: "An explainer built from a sequence of figures."
  - id: controls-under-the-figure
    rule: "Put each control right under or beside the figure it changes, tinted like the quantity it controls, with a live readout of the value and what it means, such as 'Epoch: 6/99', and a reset where the figure can get lost."
    when: "Any figure the reader can change."
  - id: text-as-legend-when-introduced
    rule: "Words in the text may take the colour of the figure part they name and act as its legend, and a slider may go unlabelled, only when the sentence just before the figure names each one. Coloured words also carry a small matching shape, such as '■ servers' or '● requests', so colour is never the only cue."
    when: "Explainers that link prose to figures by colour."
  - id: asides-out-of-the-column
    rule: "Keep maths, proofs and asides out of the main line: in side notes, or in boxes the reader can open. Ask the reader's next question in the text before answering it."
    when: "Explainers with optional depth."
defining:
  - open-with-a-working-example
  - sentence-before-figure
  - one-new-thing-per-figure
  - controls-under-the-figure
  - text-as-legend-when-introduced
  - asides-out-of-the-column
---

## About

Learned from 31 admired explainers (Ciechanowski, Distill, The Pudding, Red Blob Games, samwho, Setosa) in the outside-source study, 2026-12-02.
