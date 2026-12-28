---
id: feedback-and-loading-polish
name: Feedback, Loading & Notification Polish
summary: Small implementation details around how a system visibly confirms an action or communicates ongoing state — toasts, button loading states, undo affordances, progress indicators — that a generic UI typically gets flat or skips.
scope: pattern
appliesTo:
  - toast
  - notification
  - snackbar
  - auto-dismiss
  - undo
  - loading button
  - submit button
  - double submit
  - double click
  - progress bar
  - determinate
  - indeterminate
  - skeleton
  - crossfade
  - cross-fade
  - feedback
  - polish
  - long task
  - agent
  - elapsed time
  - steps
  - result
requirements:
  - id: toast-auto-dismiss-timing
    rule: "A default auto-dismiss timeout of 5 seconds is the real, widely-documented convention for a non-critical toast notification. This is a starting point, not an absolute: WCAG 2.2.1 (Timing Adjustable, Level A) requires that a timed response give the user enough time to read and act on it, so a toast carrying an action (not just information) needs either a longer timeout, a way to extend it, or to not auto-dismiss at all (see undo-toast-pattern below for the specific case of a toast carrying an Undo action)."
    when: Any transient toast/snackbar notification shown after a user action or system event.
  - id: toast-pause-on-hover
    rule: A toast's auto-dismiss timer must pause while the user hovers or focuses it, and resume (or restart) once they stop. Without this, a toast can vanish mid-read, and for a user with cognitive or motor impairments a fixed countdown can make the notification effectively unreadable. This is not just a nicety — it is how a toast satisfies WCAG 2.2.1's "enough time" requirement while still auto-dismissing by default.
    when: Any auto-dismissing toast/snackbar.
  - id: toast-stacking-and-position
    rule: When multiple toasts are active at once, stack them vertically rather than overlapping, cap the visible stack at a small number (around 5) rather than letting an unbounded queue pile up, and keep the newest toast nearest the point the user is already looking — nearest the trigger, at the end the stack grows from. Choose a toast screen position (bottom-right vs. top-right vs. bottom-center, etc.) as a per-product convention, state it explicitly, and apply it consistently.
    when: Any UI where more than one toast/snackbar can be visible at the same time.
  - id: undo-toast-pattern
    rule: For a reversible destructive or state-changing action, complete it immediately without a blocking confirmation dialog and show a toast carrying an explicit Undo action for a real window of time, longer than the default 5 seconds for a plain informational toast. Make the undo window adjustable up to about 30 seconds, consistent with WCAG 2.2.1's timing-adjustable requirement. A confirmation dialog is still appropriate when the action's severity warrants one. The Undo button invokes the inverse command to roll back the action.
    when: Any user-reversible action that would otherwise need a blocking "are you sure?" confirmation before completing (send, delete, archive, move).
  - id: button-loading-double-submit
    rule: On submit, disable the button and switch its visible state to indicate work in progress (spinner and/or a label change like "Save" → "Saving…"), and re-enable it if the operation fails so the user can retry without reloading the page. Client-side disabling alone is a UX signal, not a real guarantee against duplicate submission (a fast double-click, a slow network retry, or a race condition can still slip through) — real protection needs a server-side idempotency mechanism as the actual safeguard, with the disabled-button state existing for perceived feedback, not as the sole defense.
    when: Any form or action button that triggers an async submit/save operation.
  - id: progress-determinate-vs-indeterminate
    rule: Use a determinate progress indicator (fills 0% to 100%, optionally with an explicit percentage or ETA) only when the actual completion rate can be measured. Use an indeterminate indicator (continuous motion, no implied endpoint) when progress cannot be measured or communicating an ETA would be meaningless. If progress information becomes available partway through an operation that started indeterminate, switch the same indicator from indeterminate to determinate rather than running two different components.
    when: Any operation long enough to need a progress indicator.
  - id: skeleton-to-content-crossfade
    rule: When real content replaces a skeleton placeholder, cross-fade rather than swap abruptly — the skeleton fades out while the real content fades in, avoiding a jarring jump or layout shift. If the newly-loaded content is a list, stagger the transition for four or more items; animate fewer items as one group.
    when: Any transition from a skeleton/placeholder loading state to the real, loaded content.
  - id: long-work-names-step-and-time
    rule: "Long or multi-step work names the step it is on, shows elapsed time or a count done of total, and keeps a Stop or Cancel visible throughout, such as 'Reading files · 12s' or '2 of 4 done'. A bare spinner past a few seconds reads as stuck."
    when: "Any wait longer than a few seconds, and any work made of several steps, including agent and generation tasks."
  - id: wait-timing-ladder
    rule: "Match the wait signal to the wait: show nothing for very short waits, a skeleton or inline spinner from about one second, and named steps with elapsed time for long ones."
    when: "Choosing how to show that something is loading or working."
  - id: confirm-with-the-result
    rule: "Confirm that something finished by showing its result where it will live, such as the generated image replacing its placeholder or the ticked task striking through and leaving the list, rather than only a tick or a toast."
    when: "Any action whose result can be shown in place. When it cannot, the message names the object and its new state, such as 'Invoice 25-001 sent', and a destructive one offers Undo where the action allows it."
defining:
  - toast-auto-dismiss-timing
  - toast-pause-on-hover
  - toast-stacking-and-position
  - undo-toast-pattern
  - button-loading-double-submit
  - progress-determinate-vs-indeterminate
  - skeleton-to-content-crossfade
---

