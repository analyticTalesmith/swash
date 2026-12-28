---
id: ecommerce-layout
name: E-Commerce Product & Checkout Layout
summary: Product detail page (PDP) and checkout-flow structure.
scope: component
appliesTo:
  - ecommerce
  - checkout
  - product detail page
  - pdp
  - buy box
  - order summary
  - payment
  - pay
  - place order
  - upsell
  - express pay
  - apple pay
  - google pay
  - order review
  - declined
requirements:
  - id: checkout-step-count-is-not-the-lever
    rule: "Single-page vs. multi-step checkout structure is not itself what drives completion. Users can navigate multiple steps when each is simple; unexpected extra costs revealed late, forced account creation, and payment-trust concerns can drive abandonment. Grouping and staging fields can make a longer form feel easier than a shorter, flat form. Group fields by logical task when splitting into steps; don't split arbitrarily and don't default to single-page just because it has fewer clicks."
    when: Deciding checkout-flow structure for any e-commerce purchase path.
  - id: order-summary-sticky-sidebar
    rule: Show the order summary in a persistent sticky sidebar throughout checkout when the viewport has room for one — it functions as a constant reminder of what the user is about to purchase. On narrow viewports without room for a sidebar, collapse it to a summary bar at the top of the page rather than dropping it.
    when: Any multi-field checkout flow with a non-trivial cart (more than a single line item, or any flow long enough that the cart contents could fall out of view).
  - id: pdp-image-gallery-primacy
    rule: Make the product image gallery easy to browse fully so users do not overlook available images. Organize below-the-fold content with a clear layout, such as horizontal tabs, a sticky table of contents, collapsed sections, or one long page; a poor layout can drive users away.
    when: Any product detail page with more than one product image and any below-the-fold content (specs, reviews, related items).
  - id: buy-box-grouping
    rule: Group the 'buy box' — price, discount, quantity selector, stock/availability indicator, and the primary Add to Cart action — as one visually cohesive unit near the top of the page, not scattered across the layout. Treat its placement separately from the image gallery and long-form product content below the fold.
    when: Any product detail page.
  - id: pay-moment-three-states
    rule: "Design the moment of paying as three states. Pressing pay shows a processing state on the button or screen and blocks a second press. Success leads to a confirmation that says what happens next: the order number, the receipt, when it arrives and how to track it. A refusal says what went wrong in plain words, keeps the order and everything entered, and offers another way to pay."
    when: "Any checkout, booking or payment that charges the person."
  - id: review-edits-in-place
    rule: "On the order review, let people change the address, delivery choice or payment method from the summary itself and come straight back to the review, without starting the checkout again."
    when: "A checkout with a review or summary step before paying."
  - id: checkout-upsell-one-optional
    rule: "Show at most one offer between the cart and paying, such as a membership, an add-on or insurance. Never pre-select it, let it be declined in one tap, and add its price to the total only when it is chosen."
    when: "A checkout that wants to offer something extra before payment."
  - id: express-pay-first-mobile
    rule: "On a phone, offer the platform's express pay first when it is available, then a saved method, then card entry. On the web, show express pay buttons above the card form."
    when: "Choosing the order of payment methods in a checkout."
defining:
  - checkout-step-count-is-not-the-lever
  - order-summary-sticky-sidebar
  - pdp-image-gallery-primacy
fitsPages:
  - marketing
avoidPages:
  - dashboard
  - app
---

