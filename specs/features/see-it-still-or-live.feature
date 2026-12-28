Feature: See it still or live

  The review page shows everything in one of two ways. Still is for marking up: nothing moves, so a note lands where
  it was meant to. Live is the real thing: it hovers, presses, types and plays.

  @system @F.9
  Scenario: switches-from-still-to-live-in-place
    Given the home page shown still in the review page, scrolled to the price
    When the person switches to Live and points at the button
    Then the button shows its hover, at the same place on the page

  @system @F.9
  Scenario: replays-an-entrance
    Given a page whose heading fades in
    When the person presses Replay
    Then the heading fades in again

  @system @F.9
  Scenario: plays-a-deck-with-its-transitions
    Given a deck of three slides whose second slide reveals two points in turn
    When the person plays it and presses next four times
    Then they have seen both points appear and stand on the third slide

  @system @F.9
  Scenario: shows-the-running-app-live
    Given a listed page whose dev server is running
    When the person switches to Live
    Then the app itself is shown, and its counter counts

  @system @F.9
  Scenario: says-when-the-app-is-not-running
    Given a listed page whose dev server is stopped
    When the person switches to Live
    Then the page says it isn't running and keeps the still copy

  @system @F.9
  Scenario: opens-an-app-that-refuses-a-frame-in-its-own-tab
    Given a listed page whose app does not allow itself to be shown inside another page
    When the person switches to Live
    Then the page says so and offers the app in its own tab

  @system @F.9
  Scenario: leaves-a-note-about-a-moment-of-motion
    Given a page whose heading slowly fades in, shown live
    When the person notes the moment while it fades and saves
    Then the saved note says which moment of which part it is about

  @system @F.9
  Scenario: shows-motion-anyway-on-a-device-that-asks-for-less
    Given a device that asks for less motion and a page that respects it, shown live
    When the person asks to see the motion anyway and presses Replay
    Then the heading fades in

  @system @F.9
  Scenario: tries-the-kit-s-controls
    Given the brand kit shown live
    When the person presses a switch and picks a tab
    Then the switch turns and the tab is picked

  @integration @F.9
  Scenario: shows-the-kit-s-motion-moving
    Given a design system with two motion tokens
    When the board is written
    Then each is shown on a moving sample, with its plain name and use
