Feature: Light and dark mode that follows the system, with a switch when asked
  As a developer, I want a web app in Tailwind to support light and dark mode without my wiring it, so that it
  follows the person's system setting by default, offers a switch only when I or the brief ask for one, and
  meets the same floors in both modes. Both modes take every colour from the brand design system's own tokens
  (its light and dark palettes), never a library's or Tailwind's defaults, and dark is never the light palette
  inverted (the generator designs each palette on its own).
  The project tool writes the dark variant for Tailwind v4 and a config for Tailwind v3 (set by
  "tailwindVersion" in design/swash.json); the plugin's design-build skill carries the switch; the rendered checks
  run each page in each mode and name the mode on every finding.
  Web apps support dark and light mode that follows the system preference, with a toggle if asked, in the brand
  design system's colours (owner, 2026-12-15).

  @integration @E.4
  Scenario: makes-the-dark-variant-follow-the-theme-switch
    Given a design folder with light and dark colour tokens and Tailwind v4
    When the project tool runs
    Then the Tailwind CSS declares a dark variant on the dark theme's selector

  @integration @I.1
  Scenario: writes-a-tailwind-v3-config
    Given settings that name Tailwind v3
    When the project tool runs
    Then design/maps/tailwind.config.js maps each colour to its variable and sets the dark mode selector

  @system @D.4
  Scenario: follows-the-system-setting-without-a-switch
    Given a web app built from a system with light and dark palettes and no request for a switch
    When it loads with the system set to dark
    Then it shows the system's dark colour tokens and has no mode switch

  @system @D.4
  Scenario: adds-a-switch-when-asked
    Given a request for a web app "with a dark mode toggle"
    When the page is built
    Then it has a switch for system, light and dark, and the choice is kept on reload

  @system @G.3
  Scenario: checks-a-page-in-both-modes
    Given a built page with a dark palette
    When the rendered checks run
    Then each finding names the mode it was found in, and both modes were rendered

  @system @G.3
  Scenario: finds-a-pair-that-fails-only-in-dark
    Given a page whose muted text passes in light and fails in dark
    When the rendered checks run
    Then there is a contrast finding with mode "dark"
