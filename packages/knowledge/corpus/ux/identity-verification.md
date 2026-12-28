---
id: identity-verification
name: "Identity Verification"
summary: "Proving who someone is with a document, a selfie or a government number, from the first ask to approval."
scope: pattern
appliesTo:
  - identity verification
  - id check
  - kyc
  - know your customer
  - document scan
  - selfie
  - liveness
  - passport
  - driving licence
  - under review
requirements:
  - id: verification-why-and-steps-first
    rule: "Before any capture, say why the check is needed, what the person will need to hand (which documents), how long it takes, and list the steps. Ask for it when the person needs what it unlocks, after first use where the law allows."
    when: "Any flow that asks a person to prove their identity."
  - id: capture-guidance-and-check
    rule: "Guide each capture with a frame and short tips on light and glare, capture automatically when the picture is sharp, and let the person look at the photo before sending it. A failed capture names the problem and its fix (too blurry, glare, move closer) and offers a retake."
    when: "Capturing a document photo or a selfie."
  - id: honest-pending-and-alternative
    rule: "After sending, say how long the review usually takes, what the person can do in the meantime, and how they will hear back. A rejection gives the reason and the next step. Offer another way through when capture keeps failing, such as uploading a file or contacting support."
    when: "The time between sending verification and its result, and any failure."
defining:
  - verification-why-and-steps-first
  - capture-guidance-and-check
  - honest-pending-and-alternative
fitsPages:
  - app
---

## About

Learned from 31 identity flows in shipped apps (ui-catalogue study, 2026-12-02).
