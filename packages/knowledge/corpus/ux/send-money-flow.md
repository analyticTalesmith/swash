---
id: send-money-flow
name: "Send-Money Flow"
summary: "The flow for sending or requesting money: amount, recipient, review, confirm and receipt."
scope: pattern
appliesTo:
  - send money
  - transfer
  - pay someone
  - request money
  - peer to peer
  - top up
  - amount entry
  - number pad
  - receipt
requirements:
  - id: amount-first-on-number-pad
    rule: "Start with the amount: a large figure the person types on a number pad, with the currency shown and the available balance or limit beside it. Pick the recipient next, with recent and frequent people first."
    when: "Any flow where a person sends, requests or moves an amount of money."
  - id: review-shows-fee-and-arrival
    rule: "Before confirming, show one review with the recipient, the amount they will receive, any fee or exchange rate, and when the money will arrive. Nothing that changes the cost appears after this screen."
    when: "The step before money is sent."
  - id: confirm-then-receipt
    rule: "Confirm with biometrics or a PIN rather than a second form, show a processing state, then a receipt with the reference, a way to share it, and, where the service allows, how long the person has to cancel."
    when: "Completing a transfer or payment to a person."
defining:
  - amount-first-on-number-pad
  - review-shows-fee-and-arrival
  - confirm-then-receipt
fitsPages:
  - app
---

## About

Learned from 27 payment flows in shipped apps (ui-catalogue study, 2026-12-02).
