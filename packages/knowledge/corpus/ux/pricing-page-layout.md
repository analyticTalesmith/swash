---
id: pricing-page-layout
name: Pricing Page Layout (Tiered Plan Comparison)
summary: The macro-structure of a tiered SaaS pricing page — self-serve plan pricing plus a multi-tier feature comparison table.
scope: component
appliesTo:
  - pricing
  - pricing page
  - plans
  - plan comparison
  - tiers
  - tiered pricing
  - comparison table
  - saas pricing
  - pricing order
  - recommended plan
  - pricing questions
requirements:
  - id: show-real-price-for-self-serve-tiers
    rule: Show a real, specific price for any tier a self-serve buyer could plausibly choose without a sales conversation. Do not gate that tier's price behind a "Contact us" link — hiding a self-serve-plausible price reads to the buyer as either too-expensive-to-show or unnecessary friction, and either reading costs conversions. Reserve "Contact us" for genuinely custom/enterprise tiers where price legitimately varies by negotiation.
    when: Any pricing page tier that a buyer could self-serve sign up for without a sales call.
  - id: comparison-table-structured-for-scanning
    rule: "Structure a multi-tier comparison table for scanning, not line-by-line reading: group differentiating features by theme, keep row order consistent across every tier column, and use a clear, consistent include/exclude marker (not inconsistent phrasing per row) for each feature."
    when: Any pricing page presenting 2 or more tiers side by side with a feature comparison.
  - id: pricing-page-order
    rule: "Lay out a pricing page as the tiers first, with the recommended one marked by fill and a label and a heading that names the way to buy ('Start free. Upgrade when you're ready.'), then the comparison table, then questions about billing, then a way to contact a person."
    when: "A dedicated pricing page, or a pricing section with more than one tier."
defining:
  - show-real-price-for-self-serve-tiers
  - comparison-table-structured-for-scanning
fitsPages:
  - landing
  - marketing
---

