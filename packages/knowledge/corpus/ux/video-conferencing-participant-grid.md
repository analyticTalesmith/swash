---
id: video-conferencing-participant-grid
name: Video Call Participant Grid
summary: "The live participant tile grid — multi-party video: active-speaker promotion, self-view, screen-share layout switching, per-participant network quality, and graceful degradation past a render/bandwidth cap."
scope: component
appliesTo:
  - video conference
  - video call
  - video conferencing
  - participant grid
  - tile view
  - gallery view
  - active speaker
  - dominant speaker
  - screen share
  - screen sharing
  - self view
  - network quality
  - connection quality
  - jitsi
  - bigbluebutton
  - zoom
requirements:
  - id: dominant-speaker-detection-debounced
    rule: Identify the dominant/active speaker from continuous audio-level data, not raw instantaneous volume, and explicitly guard against false-switching on transient noise or single-word utterances — a cough or a brief "mhm" must not steal the promoted/highlighted tile from whoever is actually speaking.
    when: Any video-conferencing grid that promotes or highlights the currently-speaking participant's tile.
  - id: self-view-hide-affordance
    rule: Ship an explicit "hide self-view" control that stops rendering the local participant's own tile to themselves (while they remain visible to everyone else) — don't treat self-view as an always-on cosmetic mirror with no escape.
    when: Any video-conferencing grid that renders the local participant's own camera feed back to them.
  - id: screen-share-layout-transition
    rule: Treat a participant starting a screen-share as a distinct layout-mode transition (active-speaker-plus-filmstrip or side-by-side share-and-gallery), not a naive continuation of the standalone grid with the shared screen crammed in as one more tile — and treat the plain multi-participant grid view itself as conditional on a minimum participant count, not always available.
    when: Any video-conferencing grid where a participant can share their screen.
  - id: network-quality-discrete-indicator
    rule: Surface each participant's network condition as a small, discrete-level indicator (e.g. a bars/badge icon on their tile) derived from an aggregated quality score, not as raw packet-loss/jitter/bitrate numbers exposed directly to end users.
    when: Any video-conferencing grid that shows per-participant connection/network state.
  - id: graceful-degradation-bandwidth-cap
    rule: Once participant count exceeds what can be reasonably rendered/transmitted, stop sending/rendering full video for the lowest-relevance participants (audio-only or an avatar-placeholder tile instead), selected by actual relevance (e.g. most-recently-active speakers), not simply the first N to join or an unbounded render of every tile regardless of count.
    when: Any video-conferencing grid whose participant count can exceed a practical render/bandwidth limit.
defining:
  - dominant-speaker-detection-debounced
  - self-view-hide-affordance
  - screen-share-layout-transition
  - network-quality-discrete-indicator
  - graceful-degradation-bandwidth-cap
fitsPages:
  - app
avoidPages:
  - landing
  - marketing
---
