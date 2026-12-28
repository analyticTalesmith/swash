---
id: hero-section
name: Hero Section
summary: The above-the-fold region of a landing/marketing page — headline, subheadline, primary call-to-action, and often a supporting visual.
scope: component
appliesTo:
  - hero
  - hero section
  - headline
  - subheadline
  - above the fold
  - landing page
  - call to action
  - viewport height
  - 100vh
  - eyebrow
  - announcement pill
  - proof
  - social proof
  - headline emphasis
  - try it
requirements:
  - id: headline-subheadline-role-distinction
    rule: "A hero's headline and subheadline do two different jobs, not one job split across two lines. The headline's only job is to confirm the visitor is in the right place — it should echo the specific promise that got them there (an ad, a search result, a referral) and be specific enough that a close competitor couldn't reuse the same line verbatim; a generic headline (\"The best way to manage your team\") fails this even if it's well-written. The subheadline's job is different: 2-3 sentences of context that name who the product is for, what benefit it delivers, and what makes the approach different — addressing the visitor's motivation and any immediate hesitation, not restating the headline in smaller type."
    when: Any hero section with both a headline and a subheadline.
  - id: hero-single-cta-outperforms-multiple
    rule: A hero with a single, clear primary call-to-action converts measurably better than one offering multiple competing CTAs — more choices in the hero raise the visitor's decision cost, not their odds of finding the right one. Default to exactly one primary CTA in the hero itself (a secondary, visually subordinate action, e.g. "Watch demo" next to "Start free trial," is a real, common exception, but avoid stacking several equally-weighted options).
    when: Any hero section's call-to-action area, specifically the number of calls to action.
  - id: viewport-height-unit-choice
    rule: If a hero is meant to fill the viewport, use `100dvh` (dynamic viewport height) rather than `100vh`. On mobile, browser address and toolbars change the visible area as they hide and reveal during scroll, so a `100vh` hero can be cropped or leave a scroll gap. `100dvh` tracks the visible viewport as browser chrome changes; `100svh` and `100lvh` provide the smallest and largest bounds. Whether the hero should fill the viewport is a design judgment.
    when: Any hero section, or other full-bleed section, sized to the viewport height.
  - id: hero-eyebrow-real-news
    rule: "A small pill above the hero headline is allowed when it carries something true and current, such as a launch, an event, a version or a live count, and links to it. A decorative label that only names the section or category is a tell; leave it out."
    when: "Deciding whether a hero has a label or pill above its headline."
  - id: hero-stressed-phrase-once
    rule: "Stress at most one phrase in a headline, by a second tone, one accent colour or an italic counter-line, and only on the words that carry the point. Stressing a filler phrase, or stressing a phrase in every heading on the page, is a tell."
    when: "A headline that sets part of its words apart in colour, tone, weight or style."
  - id: hero-proof-in-first-screen
    rule: "Put one concrete piece of proof inside or right under the hero, within the first screen: a live number, named customers or backers, a rating, or the price and fees. One specific line beats a row of vague badges further down."
    when: "A landing or product page that has real proof to show."
  - id: hero-offers-the-first-step
    rule: "When the product can be tried in one step, the hero offers that step itself, such as a search field, a prompt box, an install command, a working demo or a buy button with its price, instead of a generic 'Get started' that leads elsewhere."
    when: "A hero for a product whose first use fits in one input or one action."
defining:
  - headline-subheadline-role-distinction
  - hero-single-cta-outperforms-multiple
  - viewport-height-unit-choice
fitsPages:
  - landing
  - marketing
avoidPages:
  - dashboard
  - app
---

