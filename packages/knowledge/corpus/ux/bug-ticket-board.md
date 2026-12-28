---
id: bug-ticket-board
name: Bug / Ticket Board
summary: Kanban-shaped issue tracker specialized with ticket fields (status, assignee, priority, labels).
scope: component
appliesTo:
  - bug tracker
  - ticket board
  - issue tracker
  - kanban
  - priority
  - assignee
  - status
  - labels
requirements:
  - id: priority-not-universally-native
    rule: 'Do not assume every ticket-board backend has a native, sortable priority field. When generating against a backend without confirmed native priority support, fall back to a label/tag representation (e.g. "P0-critical") rather than assuming a dedicated sortable field exists; labels can be filtered but not sorted as priority.'
    when: Generating a ticket board's priority UI without a confirmed backend schema.
  - id: priority-five-level-scale
    rule: "Where priority is modeled as a native field, use a 5-level scale (No priority, Low, Medium, High, Urgent). More granular custom priority levels are easy to over-specify and can lead to team-level priority-scheme debates."
    when: Designing or generating a native priority field/selector for a ticket board.
  - id: status-transitions-unconstrained-by-default
    rule: Default to allowing any-status-to-any-status transitions (drag a card to any column, or set status directly) rather than a constrained workflow state machine. Only constrain transitions when the consuming project has explicitly defined its own workflow rules; don't invent a restrictive state machine unprompted.
    when: Generating status-change behaviour for a ticket/issue.
  - id: assignee-avatar-stack-overflow
    rule: For multi-assignee tickets, show a stack of overlapping avatars up to a small cap (commonly 3), then collapse the remainder into a "+N" overflow indicator rather than listing every assignee inline.
    when: A ticket with more assignees than comfortably fit as individual avatars in the available space (typically more than 3).
defining:
  - priority-not-universally-native
  - priority-five-level-scale
  - status-transitions-unconstrained-by-default
  - assignee-avatar-stack-overflow
fitsPages:
  - dashboard
  - app
avoidPages:
  - landing
  - marketing
---

## About

Ticket boards combine status, assignee, priority, and labels.
