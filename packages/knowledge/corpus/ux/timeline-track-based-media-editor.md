---
id: timeline-track-based-media-editor
name: Timeline/Track-Based Media Editor (Video + Audio)
summary: A multi-track, time-axis-as-primary-navigation editing surface — horizontal video/audio tracks scrubbed and edited against a shared playhead, with waveform-driven audio precision, magnetic snapping, and explicit audio/video clip linking.
scope: component
appliesTo:
  - timeline
  - media editor
  - video editor
  - audio editor
  - track
  - multi-track
  - playhead
  - scrub
  - scrubbing
  - shuttle
  - waveform
  - snap
  - snapping
  - linked clips
  - clip
  - transport controls
  - nle
requirements:
  - id: jkl-variable-speed-shuttle
    rule: Transport controls must support the J (reverse), K (stop/hold), and L (forward) key convention as variable-speed shuttle controls, not simple play/pause — repeated presses of J or L increase playback speed in increments, K alone stops playback, and holding K while tapping J or L steps or slow-plays frame-by-frame. Scanning long-form video/audio at a single fixed speed is too slow for real editing work, and single-handed shuttle control frees the other hand for cutting.
    when: Any timeline editor's playback/transport controls, for both video and audio tracks.
  - id: sample-level-waveform-zoom
    rule: The timeline's zoom control must let a user zoom an audio track's waveform in far enough to distinguish individual audio samples, not merely enlarge the existing waveform image at a fixed resolution. Sample-accurate trimming and edit-point placement is only possible once individual peaks and valleys are visually distinguishable at that resolution.
    when: Any timeline editor with an audio track and a zoom control.
  - id: unified-multi-target-snapping
    rule: Dragging or trimming a clip must snap to multiple distinct target types under one unified, single-toggle snapping mode — clip start/end boundaries, the current playhead position, and user-placed markers — not separate per-target-type toggles. Gapless, frame-accurate assembly depends on all these alignment points being reachable the same way.
    when: Any timeline editor's clip-dragging, trimming, or blade/cut tool interactions.
  - id: linked-audio-video-clips-with-override
    rule: Audio and video clips from the same source must be explicitly linkable (or auto-linked on import) into one movable/editable unit, so moving, trimming, or deleting one moves/trims/deletes the other by default — audio/video sync drift is a real, named failure mode of unlinked editing. Provide an explicit, discoverable override (an unlink command, or a modifier-key-held drag) for the real cases where independent adjustment is needed, such as a deliberate J-cut/L-cut audio lead or trail.
    when: Any timeline editor where a clip has both a video and an audio component from the same source.
defining:
  - jkl-variable-speed-shuttle
  - sample-level-waveform-zoom
  - unified-multi-target-snapping
  - linked-audio-video-clips-with-override
fitsPages:
  - app
avoidPages:
  - landing
  - marketing
---
