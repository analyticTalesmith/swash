---
id: wcag22-additional-criteria
name: WCAG 2.2 Additional Success Criteria
summary: WCAG 2.2 guidance, form error summaries, and cancellable state transitions.
scope: pattern
appliesTo:
  - WCAG 2.2
  - target size
  - consistent help
  - redundant entry
  - accessible authentication
  - password manager
  - error summary
  - cancellable transition
requirements:
  - id: target-size-minimum
    rule: Web pointer targets need at least 24x24 CSS px, or equivalent spacing to an inline/adjacent target, unless the target falls under a stated exception (inline text link, user-agent-controlled control, or an essential presentation where a larger size would change the content's meaning). This is a WEB-specific rule, distinct from and not to be conflated with the native 44pt (iOS) / 48dp (Android) touch-target guidance — the two are different requirements for different platforms, not interchangeable numbers.
    when: Any pointer-operable control on a web page, especially small icon-only buttons placed adjacent to each other.
  - id: consistent-help
    rule: If a page offers a help mechanism (contact info, a chat widget, a self-help link, an automated help feature), it must appear in the same relative order/location across every page of a multi-page process, not moved around page to page — e.g. a help link in the sidebar on page 2 that relocates to the footer on page 3 forces a user who relies on its position (low vision, motor impairment, or simply habit) to re-search for it on every step.
    when: Any multi-page flow that includes a help/contact/support mechanism on more than one page.
  - id: redundant-entry
    rule: 'Information a user already provided earlier in the same process (e.g. a shipping address already entered) should be auto-populated or offered as a selectable prior value later in that process, not re-requested via a blank form the user must retype — unless re-entry is essential (e.g. re-confirming a password for security). Violating this looks like: a checkout flow that collects a shipping address in step 1, then asks for the same address again verbatim in step 3 with no pre-fill or "same as before" option, forcing the user to retype it and risking a mismatched re-entry.'
    when: Any multi-step flow where the same piece of information could plausibly be needed more than once (checkout, multi-step signup, a wizard).
  - id: accessible-authentication-minimum
    rule: An authentication step must not depend solely on a cognitive function test (remembering a password and correctly transcribing it, solving a puzzle) unless a real alternative exists — allow password managers and paste into password fields (never block paste), and offer at least one non-cognitive-test authentication method (passkeys, OAuth/social login, email magic link) where feasible.
    when: Any login, signup, or authentication-step generation.
  - id: focusable-error-summary
    rule: A form with multiple validation failures should show an error summary at the top of the form (not just inline per-field errors alone), move keyboard focus to the summary's heading/container immediately after a failed submit, and link each summary item to its corresponding invalid field — while still keeping the inline per-field errors in place, not replacing them with the summary. A visual-only summary with no focus movement and no per-field links fails keyboard and screen-reader users even though it's visible to sighted mouse users.
    when: Any form submission that fails validation on more than one field.
  - id: cancellable-state-transitions
    rule: When a compact interactive control (a chip, a toggle) changes state again while a prior state-change animation is still in flight, cancel or replace the prior animation and set the final semantic state directly, rather than depending on the animation's `animationend`/`transitionend` event to fire before the new state is allowed to apply — a rapid second interaction can otherwise leave the control's actual state and its displayed state out of sync, or leave it stuck mid-transition if the event never fires as expected.
    when: Any interactive control with an animated state transition that could plausibly be re-triggered before its animation completes.
defining:
  - target-size-minimum
  - consistent-help
  - redundant-entry
  - accessible-authentication-minimum
  - focusable-error-summary
  - cancellable-state-transitions
---
