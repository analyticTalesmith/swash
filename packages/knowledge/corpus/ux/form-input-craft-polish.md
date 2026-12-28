---
id: form-input-craft-polish
name: Form-Input Craft Polish
summary: Implementation details specific to individual input types (password, select, checkbox/radio, date, multi-step forms) that separate professional forms from generic ones.
scope: pattern
appliesTo:
  - password
  - show password
  - password strength
  - select
  - dropdown
  - combobox
  - checkbox
  - radio button
  - date input
  - date picker
  - calendar
  - form validation
  - validation timing
  - debounce
  - wizard
  - multi-step form
  - progress indicator
  - step indicator
  - label placement
  - floating label
  - inline label
  - error treatment
  - required field
  - required marker
  - asterisk
  - disabled button
  - submit button
  - sensitive data
  - date of birth
  - why we ask
  - option description
  - toggle description
  - error message
  - error copy
requirements:
  - id: password-visibility-toggle-default
    rule: "A password field's visibility toggle should default differently by device: hidden by default on desktop, with an explicit \"Show password\" control (checkbox or a Show/Hide toggle label) next to it; visible by default on mobile/tablet, with a \"Hide password\" control to mask it. The rationale is asymmetric risk and asymmetric benefit — mobile screens are easier to shield from shoulder-surfing, and seeing the password on the smaller, more error-prone mobile keyboard helps users verify what they typed before submitting."
    when: Any password input field.
  - id: password-strength-meter-caution
    rule: "A password strength meter can create false confidence and mislead users about password security: users can overestimate the benefit of adding digits and underestimate the risk of keyboard patterns and common phrases, partly because feedback may jump from red to green as soon as a new character class is added, regardless of actual predictability. If a strength meter is included, treat its colour/score as a rough signal only, never as the field's sole feedback, and avoid implying a green/strong rating is a guarantee."
    when: A password-creation field where a strength meter is being considered.
  - id: select-dropdown-long-list-alternative
    rule: "A native `<select>` dropdown should be treated as a last resort for public-facing forms with long option lists, not a default. Real, observed usability failures: users don't realize a list is scrollable and assume it's exhaustive, users expect to type to filter but can't, users confuse a keyboard-focused option with a selected one, and options can't be pinch-zoomed on small devices. Prefer narrowing the question so fewer options are needed (e.g. radios for a short, known list), or a searchable autocomplete/combobox for a genuinely long list — not a bare select."
    when: Any input choosing one value from a list of options, especially once the list exceeds what fits without scrolling.
  - id: checkbox-radio-preserve-native-semantics
    rule: "When visually restyling a checkbox or radio button, hide the native input visually (e.g. `opacity: 0` plus `appearance: none`, not `display: none` or `visibility: hidden`) rather than removing it from the DOM/accessibility tree, and drive the custom visual state off the native `:checked`/`:focus-visible` pseudo-classes. This keeps native keyboard behaviour (Space/Arrow-key handling, screen-reader state announcement) working for free, and avoids the correctness risk of reimplementing that behaviour manually with ARIA and JS."
    when: Any custom-styled checkbox or radio button that departs from the browser's default appearance.
  - id: date-input-calendar-vs-text-entry
    rule: "Use a calendar-picker control only when at least one of these is true: the date sought is close to today in either direction, the choice depends on which weekday or which week it falls in, or the person has to compare it with neighbouring dates (a range, say). Otherwise, prefer plain text day/month/year fields. A calendar control must never be the only way to enter the date — it must always have a working text-input fallback, since a JavaScript-only calendar breaks progressive enhancement and blocks users who can't operate it."
    when: Deciding whether a date field needs a calendar-picker control at all, not just how to style one.
  - id: validation-timing-blur-not-keystroke
    rule: "Live inline validation should fire after the user leaves the field (on blur) or after their input has visibly stabilized — never on every keystroke. Keystroke-level validation can fire before the user has finished typing (e.g. flagging an email as invalid before they've typed the @ sign), conflicts with browser autofill, and can over-announce to screen-reader users. Check required empty fields on submit; check format and content on blur, not on every character."
    when: Any field with live (not submit-only) validation.
  - id: wizard-progress-indicator-and-back-nav
    rule: A multi-step form (a step-by-step process where later steps may depend on earlier answers) needs a visible progress indicator — numbered steps, a progress bar, or both — showing where the user is in the sequence. Back navigation to a completed step should be allowed by default, not blocked, and must preserve what the user already entered on that step rather than resetting it; treat forward-only navigation as the exception, reserved for cases with a real reason to prevent revision (e.g. a step that already triggered an irreversible side effect), not the default posture.
    when: Any form broken into multiple sequential steps/screens.
  - id: label-placement-tradeoff
    rule: "Pick a form's label placement deliberately, not by default: above-the-field labels read fastest (label and value are never in visual conflict) and work best for dense forms with many fields; floating labels (starting inside the field, animating to a caption position on focus/fill) save vertical space but briefly hide the label's context while typing and can crowd a placeholder into ambiguity if the two aren't visually distinguished; inline labels (to the left, forms a two-column layout) suit short, review-style forms but scale poorly to long labels or narrow viewports. Use one placement consistently across a single form — mixing placements within the same form reads as unpolished."
    when: Any form choosing how to position field labels.
  - id: error-treatment-tiers
    rule: "Scale a field's error treatment to how easy the mistake is to miss: a border-color change alone is the weakest signal and should never be the ONLY treatment (fails color-blind/low-vision users and is easy to miss on a long form); pair it with inline helper text under the field for most errors; reserve an additional icon (on top of border + helper text) for errors a user is likely to miss entirely at a glance (e.g. a silently-failed async validation) or that carry real consequence if unnoticed. Never rely on a toast/banner alone for a field-level error — it's gone by the time the user scrolls back to fix it."
    when: Any form deciding how much visual weight a field error should carry.
  - id: required-marker-not-color-alone
    rule: "Mark a required field with a visible symbol (typically an asterisk immediately after the label) whose colour is NOT the field's only required-vs-optional signal — pair it with the symbol itself, not a color-only cue, so color-blind users and screen readers (via `aria-required`/`required`) both get the signal. Default to marking the MINORITY case: if most fields in a form are required, mark the few optional ones instead (\"(optional)\" suffix) rather than asterisking every field, which trains users to ignore the asterisk entirely."
    when: Any form with a mix of required and optional fields.
  - id: disabled-primary-only-with-reasons
    rule: "Keep a form's primary button enabled by default and show what is missing when it is pressed. Disable it until the input is valid only when every unmet requirement is visible beside the field as the person types, such as a live checklist of password rules that tick as they are met. A disabled button with no visible reason leaves the person stuck and cannot be reached by keyboard to find out why."
    when: "Any form or setup step whose primary button could be disabled until the input is valid."
  - id: say-why-sensitive-data
    rule: "When a form asks for sensitive personal data, such as age, date of birth, a government or tax number, gender or health details, say in one short line beside the field, or behind a visible 'Why we ask' link, why it is needed and how it will be used."
    when: "Any field asking for sensitive personal data, in sign-up, setup, checkout or a profile."
  - id: option-says-its-effect
    rule: "Give each option, toggle or setting one short line saying what choosing it does: the price, the time, who will see it, how often it runs or what it leaves out, such as 'Collect in 12 mins · 3.7 km'. A bare label leaves the person to guess."
    when: "Any choice, toggle or setting whose effect is not obvious from its name."
  - id: error-names-cause-fix-and-way-out
    rule: "An error message sits where the failure happened, says in plain words what went wrong and how to fix it, and makes the way out the main button, such as 'Resend code' or 'Try another way'. A code or 'Something went wrong' alone is not enough."
    when: "Any error shown to the person, in a field, a form, a sheet or a full screen."
defining:
  - password-visibility-toggle-default
  - password-strength-meter-caution
  - select-dropdown-long-list-alternative
  - checkbox-radio-preserve-native-semantics
  - date-input-calendar-vs-text-entry
  - validation-timing-blur-not-keystroke
  - wizard-progress-indicator-and-back-nav
  - label-placement-tradeoff
  - error-treatment-tiers
  - required-marker-not-color-alone
---

