Feature: An agreed plan becomes a film
  As a person launching or teaching something, I want the plan I agreed to made into a film whose moves say what the
  plan says, as a file I can share, so that people get it without reading.
  Serves Make and Export.

  @integration @M.5
  Scenario: finds-how-to-make-something-that-moves
    Given requests for a promo video, a tutorial and an animated GIF
    When Claude looks up each medium
    Then each gets the video entry, with its own shape and a success to judge by

  @system @E.3
  Scenario: renders-every-frame-of-a-timeline
    Given a 2 second timeline at 30 frames a second and ffmpeg installed
    When it is exported
    Then the MP4 has 60 frames at the size asked for, and the frame at 1 second matches the page at 1 second

  @system @E.3
  Scenario: makes-a-video-without-ffmpeg
    Given no ffmpeg on the computer
    When a timeline is exported as a video and as a GIF
    Then the MP4 is written by the browser, and the GIF is refused with what it needs

  @system @E.3
  Scenario: reports-flashing-and-words-gone-too-soon
    Given a timeline that flashes five times a second and shows eight words for half a second
    When it is checked
    Then both are reported with the times they happen
