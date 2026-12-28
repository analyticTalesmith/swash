---
id: realtime-collaboration-polish
name: Real-Time Collaboration Polish
summary: Visible interface conventions for live multi-user presence, concurrent editing, and connection status.
scope: pattern
appliesTo:
  - presence
  - collaboration
  - multiplayer
  - live cursor
  - avatar stack
  - concurrent editing
  - field lock
  - connection status
  - online
  - offline
  - reconnecting
  - polish
  - craft
requirements:
  - id: presence-avatar-and-live-cursor
    rule: "Show who else is present via two complementary channels: a persistent avatar strip (one avatar per active participant, conventionally top-right) as the always-visible roster, and a live cursor with a name label following each participant's actual pointer position inside the shared canvas/document, so presence is legible even without looking at the avatar strip. Presence data is high-frequency and should be throttled/debounced, with cursor updates about every 50 ms and live cursors hidden beyond about 200 concurrent viewers for render performance rather than degrading silently as participant count grows."
    when: Any real-time collaborative canvas, document, or board with more than one concurrent viewer/editor.
  - id: concurrent-edit-indicator-tradeoff
    rule: "There are two real, valid approaches to showing that a field or document is being edited by someone else concurrently, not one canonical answer — pick deliberately rather than defaulting without thinking: (1) field-level locking, where the specific field being edited shows as disabled/read-only to other participants with an indicator of who holds it, appropriate when true conflicting writes must be prevented; (2) live-cursor/color-per-user editing, where multiple people can edit simultaneously and see each other's coloured cursors/selections, appropriate when the underlying data model can merge concurrent changes. Don't mix metaphors within one feature — a lock icon implies exclusive access, and showing it alongside live simultaneous edits from the same field contradicts the affordance."
    when: Any single field or document region that more than one participant could attempt to edit at the same time.
  - id: connection-status-indicator
    rule: "Never signal connection state with colour alone (a bare red/green dot fails WCAG 1.4.1 Use of Colour) — pair it with a plain-language text label, and avoid technical jargon like bare \"Offline\"; state what the user can still do (e.g. \"You're offline — changes will sync when you're back online\" beats a silent status dot). Never block the UI while disconnected: continue accepting input, queue writes locally, and sync/replay them on reconnect. Distinguish at least three states in the label/icon, not just binary online/offline: connecting, connected, and reconnecting/offline each need their own treatment, since silently collapsing \"reconnecting\" into \"offline\" hides real information from the user."
    when: Any interface backed by a persistent real-time connection (WebSocket, live sync) whose state the user needs to know.
defining:
  - presence-avatar-and-live-cursor
  - concurrent-edit-indicator-tradeoff
  - connection-status-indicator
fitsPages:
  - app
---

