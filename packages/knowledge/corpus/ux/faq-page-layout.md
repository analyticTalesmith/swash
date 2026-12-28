---
id: faq-page-layout
name: FAQ Page Layout
summary: The macro-structure of a sitewide or product FAQ page.
scope: component
appliesTo:
  - faq
  - frequently asked questions
  - help page
  - questions and answers
  - q and a
requirements:
  - id: faq-grouped-for-scanning-by-topic
    rule: "Structure a sitewide/product FAQ for scanning, not reading top to bottom: group questions by real user task or topic, phrase each question concisely, and keep answers short and bulleted rather than long prose paragraphs."
    when: Any sitewide or product-level FAQ page's content organization.
  - id: faq-supplements-not-replaces-in-context-help
    rule: Treat a standalone FAQ as a supplement to, not a replacement for, in-context help. Flow-specific questions ("how do I reset a password from this screen") belong inline near that flow; only cross-cutting or policy questions (billing, data retention, account deletion) belong in the standalone FAQ.
    when: Deciding whether a given question belongs in an inline help affordance near its flow, or in a standalone FAQ page.
defining:
  - faq-grouped-for-scanning-by-topic
  - faq-supplements-not-replaces-in-context-help
---

