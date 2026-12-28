---
id: form-layout
name: Form Layout
summary: "How the fields of a form are arranged: one column by default, related fields grouped into sections, and fields sharing a row only when they are one related unit."
scope: pattern
appliesTo:
  - form
  - single column
  - fields
  - inputs
  - layout
  - row
  - grid
  - group
  - fieldset
  - intake
  - sign up
  - checkout
  - filter bar
  - onboarding
  - account setup
  - one question per screen
  - commit
  - reassurance
  - what happens next
requirements:
  - id: form-single-column
    rule: "Lay a form out as one column by default, on every screen width. On wide screens keep the column at a readable width (about 30 to 40rem) and place it deliberately: left-aligned with supporting text beside it, or centred. Do not spread fields across the page to fill it. The reading order is the filling order."
    when: "Any screen whose main job is entering information: intake, sign-up, checkout, edit forms, dialogs with fields."
  - id: form-group-sections
    rule: Group a long form's fields into sections of related information, each with one short heading, and separate the sections by the larger spacing rung, not by boxing every field. Order sections as the user would answer them, with the required and most important first. Radio and checkbox groups sit under one group label with their options close together.
    when: A form with more than about six fields, or fields of more than one kind of information.
  - id: form-row-only-when-related
    rule: "Put fields in one row only when they form one related unit: first and last name, city and postcode, a date range, a value and its unit. Do not put unrelated inputs side by side to save height. A row of unrelated inputs is correct only in a filter bar above a table or list, or in a settings panel. On narrow screens a row stacks to one column."
    when: Placing two or more fields on the same line.
  - id: mobile-setup-one-question-per-screen
    rule: "On a phone, a sign-up or setup flow asks one question per screen, or one related unit: a full name, a date, an address. Never split a related unit across screens, such as first, middle and last name on three screens. Each screen keeps its primary action in reach and the flow shows how far along the person is."
    when: "A sign-up, onboarding or setup flow on a phone. A desktop form, and a short form such as sign-in, stays on one screen."
  - id: say-what-happens-next
    rule: "Beside the button that commits, say in one line what happens next or what the person can count on, such as 'We'll email you when the order ships', 'Submissions are anonymous' or 'You can close this window'."
    when: "Any submit, send, pay or confirm step whose result is not immediate or whose consequences the person may worry about."
defining:
  - form-single-column
  - form-group-sections
  - form-row-only-when-related
fitsPages:
  - app
  - form
---

## About

Rows of unrelated inputs belong to filter bars and settings panels.
