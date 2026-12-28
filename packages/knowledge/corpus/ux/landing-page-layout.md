---
id: landing-page-layout
name: Landing / Marketing Page Layout
summary: The macro-structure of a marketing/landing page — hero, trust-building content, feature explanation, and a call to action.
scope: component
appliesTo:
  - landing page
  - marketing page
  - homepage
  - hero section
  - above the fold
  - call to action
  - feature section
  - feature grid
  - card grid
  - bento
  - asymmetric layout
  - imagery
  - hero image
  - placeholder image
  - avatar
  - portrait
  - illustration
  - photography
  - newsletter
  - email capture
  - subscribe
  - signup band
  - cta band
  - footer
  - disclaimer copy
  - no spam
  - page shell
  - macro layout
  - site architecture
  - nav hero sections footer
  - app shell
  - sidebar shell
  - docs shell
  - genericness
  - navigation
  - nav
  - feature tabs
  - feature preview
  - mood
  - portfolio
  - agency
  - closing call to action
  - page close
  - section heading
  - benefit heading
  - feature layout
requirements:
  - id: hero-provides-signposts-not-decoration
    rule: "Content above the fold must give a real glimpse of what the page offers and a reason to keep scrolling — not just a large decorative hero image/video with no supporting text. A hero that's purely decorative creates a \"false floor\": it looks like the page ends there, and users don't scroll past it speculatively. If using a large banner/video, make sure real content (a headline, a hint of the next section) peeks into view above the fold alongside it."
    when: Any landing page's hero/above-the-fold section, especially one built around a large image or video. The most common way to do it is a product preview cropped by the bottom edge of the first screen. Portfolio, agency, brand and editorial pages may lead with mood alone, such as a type statement or a full-bleed picture, as long as a line of text or the edge of the next section shows there is more below; product and service pages keep this rule.
  - id: f-pattern-is-symptom-not-template
    rule: "Don't design content to fit an F-shaped scan pattern (front-load a bit of text, let it trail off) — F-pattern scanning is what happens BY DEFAULT when a page lacks strong visual hierarchy, not a layout to design toward. The actual fix for shallow, F-pattern skim-reading is better formatting: real subheadings, bolded key phrases, bulleted lists, and short paragraphs that reduce the cost of finding the point, so users read more of the page rather than skimming its top-left."
    when: Any page section with more than a couple of paragraphs of marketing/explanatory copy.
  - id: cta-label-sets-real-expectation
    rule: "A hero or primary call-to-action label promises what happens next. A vague label like Get Started can lead users to expect information instead of a signup flow or quiz. Name the actual next step, such as Start your free trial or Take our 2-minute quiz."
    when: A landing page's primary, above-the-fold call-to-action button specifically.
  - id: section-order-priority-then-trust-then-ask
    rule: "Order sections so the highest-priority content (what the product is and for whom) comes first, trust-building content (customer logos, testimonials, concrete proof) comes before the ask, and the strongest call to action repeats near the end. Treat this as a default, not a rigid template."
    when: Any landing/marketing page being laid out from scratch, absent a more specific brief-driven structure. On 153 real pages the usual order was a logo or press row within the first fifth, numbers soon after, steps and quotes in the middle, pricing and questions in the last third with questions just before the close.
  - id: color-alone-rarely-moves-conversion
    rule: "Treat button hue as a minor factor in conversion. An isolated hue change may leave contrast against the background unchanged. Give more attention to contrast, size, and copy, and avoid over-interpreting isolated colour tests."
    when: Any design decision or generated rationale that attributes a conversion or engagement improvement primarily to a button/CTA's specific hue, in isolation from its contrast, size, or copy.
  - id: uniform-feature-grid-hides-priority
    rule: "When feature content has unequal priority, avoid a row of equal-size cards that hides that hierarchy. Size the flagship feature larger than supporting features, using an asymmetric layout where appropriate. Use size to encode real importance, not as decoration, and avoid more than about three distinct sizes on a page."
    when: A landing/marketing page's feature-explanation section rendering 3+ cards whose real-world content priority is genuinely unequal (one flagship/hero feature alongside several supporting ones) — not a section where every card is genuinely equal-priority.
  - id: reserve-imagery-space-dont-omit-or-flatten
    rule: "For public marketing and content pages, choose an imagery approach deliberately: photography, illustration, texture and pattern, or text only. Do not omit an intended image merely because the final asset is unavailable. Reserve its intended space and use a deterministic, on-brand placeholder, such as an inline SVG or generated image using the system's colours, with descriptive alt text and a code comment marking it for replacement before shipping. Avoid an unstyled grey box or treating a placeholder as final. Do not reserve image space for a deliberately text-only design. This guidance does not apply to app interfaces, where imagery is usually unnecessary, except for functional image controls such as an avatar upload."
    when: Any PUBLIC MARKETING/CONTENT website page (not app/product UI) where the brief's own copy/persona voice implies real imagery (photos, illustrations, an avatar/portrait) but no final asset is available yet — most commonly a hero section, an about-page identity/portrait slot, or a feature section whose copy explicitly references visual content the page doesn't show.
  - id: vary-the-newsletter-cta-band-shape-and-copy
    rule: "Choose the structure and copy of an editorial newsletter signup to fit the page's voice. Options include a bordered or tinted band with heading, input, and button; an inline strip without a card; a signup integrated into the footer; or a marginal note or sidebar. A boxed band can suit a conversion-forward or enterprise voice, while a quieter treatment can suit a restrained, literary, or anti-marketing voice. Choose reassurance such as no spam deliberately; consider a specific cadence, a preview of the content, or no reassurance instead. If other sections already use bordered cards, consider a different shape. This applies to editorial email signup, not account or billing subscriptions."
    when: Any landing or about page's bottom-of-page newsletter/email-capture or subscribe CTA section, especially when it is the last content section before the footer.
  - id: choose-a-page-shell-archetype-explicitly
    rule: "Before writing HTML, explicitly choose how navigation, hero or masthead, primary and secondary content, and footer relate spatially. Match the shell to the content and persona. Options include a navigation-hero-sections-footer shell, persistent sidebar, editorial masthead, single-column reading layout, split screen, documentation shell, list-detail, feed, scrolling narrative, command console, or conversational shell. A marketing shell is appropriate when it fits, such as a single product pitched to a new visitor."
    when: The start of building any page from scratch — before writing HTML — especially when a persona/content brief has a clear identity (a tool, a publication, a docs surface, a chat product) that a generic marketing shell would flatten.
  - id: feature-list-drives-preview
    rule: "To show several features of one product, let a short list or row of tabs choose one feature at a time and change a single large preview beside or below it to match, rather than giving each feature an equal card with a small picture."
    when: "A section showing three or more features that each have something to show."
  - id: site-nav-few-destinations
    rule: "A site's top navigation shows the few destinations people need, about three to five, plus at most one action, which repeats the page's main action. Everything else goes to the footer or a menu."
    when: "The top navigation of a marketing, product or portfolio site."
  - id: close-on-one-statement
    rule: "End the page on one short statement and one button, on a ground of its own: a line that restates the promise, or the hero's input or button repeated. Two paths are fine when the page serves two audiences. Portfolio and studio pages end on a way to get in touch."
    when: "The last section before the footer of a landing, product or portfolio page."
  - id: headings-name-the-benefit
    rule: "Name each feature section by what the person gets, such as 'Protect your wallet from surprise bills', not by the feature's name. A small tag naming the feature may sit above it only when it tells the reader something the heading does not, at most one per section and never one per card."
    when: "Headings of feature and benefit sections on a marketing page."
  - id: no-layout-more-than-three-in-a-row
    rule: "Do not repeat one feature layout more than three times in a row. Mix a single large demo, alternating text and picture rows, and a list or tabs that drive one preview, and let the most important feature take the largest form."
    when: "A page with four or more feature sections."
defining:
  - hero-provides-signposts-not-decoration
  - f-pattern-is-symptom-not-template
  - cta-label-sets-real-expectation
  - section-order-priority-then-trust-then-ask
  - color-alone-rarely-moves-conversion
  - uniform-feature-grid-hides-priority
  - reserve-imagery-space-dont-omit-or-flatten
  - vary-the-newsletter-cta-band-shape-and-copy
  - choose-a-page-shell-archetype-explicitly
---

