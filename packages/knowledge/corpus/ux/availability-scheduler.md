---
id: availability-scheduler
name: Availability Scheduler
summary: Calendar-shaped UI for defining or booking available time slots — spans two real directions (a host defining their own availability, and a booker picking a slot from someone else's).
scope: component
appliesTo:
  - availability
  - scheduler
  - booking
  - calendar
  - time slot
  - timezone
  - booker
requirements:
  - id: timezone-explicit-reconciliation
    rule: Host timezone and booker timezone are two genuinely distinct frames that must be explicitly and visibly reconciled — never let one silently override the other, and never hide which timezone the displayed times are actually in. Surface the active timezone basis as a visible, user-controllable setting, not an invisible default.
    when: Any scheduler where the person setting availability and the person booking a slot may be in different timezones.
  - id: engine-level-scheduling-concerns
    rule: Timezone detection, conflict checking (double-booking prevention), buffer time between bookings, minimum notice before a booking can be made, and booking-frequency limits are the real hard-edge-case list for this component family — treat them as engine-level concerns to design for explicitly, not UI details to improvise per-project.
    when: Scoping or generating any availability/booking scheduler, at design time.
  - id: unavailable-slot-never-color-only
    rule: Unavailable/booked time slots must be distinguishable by more than colour alone — pair the colour with a text label, icon, strikethrough, or a genuinely disabled/non-interactive cursor state, not color-coding by itself.
    when: Any visual distinction between available and unavailable/booked slots.
  - id: grid-keyboard-navigation
    rule: "Treat a calendar/time-slot picker as a real ARIA grid: Arrow keys move focus cell-to-cell (up/down = previous/next week or row, left/right = previous/next day or slot); Home/End jump to the first/last cell in the current row; Page Up/Page Down step to the previous/next month (or equivalent larger unit) while keeping focus on the same relative position; Enter or Space selects the focused cell."
    when: Any calendar grid or time-slot grid where a user picks a specific cell.
defining:
  - timezone-explicit-reconciliation
  - engine-level-scheduling-concerns
  - unavailable-slot-never-color-only
  - grid-keyboard-navigation
---

## About

Account for time zones, conflicts, and buffer rules when scheduling availability.
