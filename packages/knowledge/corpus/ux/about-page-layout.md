---
id: about-page-layout
name: About Page Layout (Company / Trust)
summary: The macro-structure of an About/company-trust page.
scope: component
appliesTo:
  - about page
  - about us
  - company page
  - trust page
  - who we are
  - contact page
  - contact information
  - company info
requirements:
  - id: answer-real-visitor-questions-with-verifiable-content
    rule: Answer the questions a real visitor actually has on an About page — who are you, what do you do, why should I trust you — with specific, verifiable content (real team members, real history, real numbers), not vague mission-statement language that could apply to any company.
    when: Any About/company page's core content decisions.
  - id: no-commitment-ask-before-trust-established
    rule: Do not ask for a commitment — signup, contact-sales, payment — on the same page as first-time trust-building content, before a visitor has had the chance to evaluate credibility signals. An About page's job is to build trust, not close.
    when: Any About/company page's calls-to-action, specifically for a visitor's first exposure to the company's trust-building content.
  - id: multi-channel-contact-info-fold-in
    rule: Fold multi-channel contact information (email, phone, physical address, social/community links as applicable) into the About page rather than shipping it as a separate contact-page archetype.
    when: A product deciding whether to build a standalone contact page vs. folding contact information into an existing page.
defining:
  - answer-real-visitor-questions-with-verifiable-content
  - no-commitment-ask-before-trust-established
  - multi-channel-contact-info-fold-in
fitsPages:
  - landing
  - marketing
avoidPages:
  - dashboard
  - app
---
