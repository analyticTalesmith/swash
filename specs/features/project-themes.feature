Feature: Project, generate, adopt and read themes
  A developer chooses one main theme for the brand and opts into extra themes, such as dark, each designed as
  its own palette in design/tokens/themes/<name>/. The project tool writes each theme's CSS so pages follow the
  person's setting and can be forced; the colour generator, sync and context handle themes too. From Prism's
  themes.feature at e84c223, the scenarios the design module handed over; validating themes is
  themes.feature's, checking them check-themes.feature's and check-generated-files.feature's, and showing them
  on the board the surfaces module's.

  @integration @D.4
  Scenario: projects-a-dark-theme-that-follows-the-device-and-can-be-forced
    Given a project whose main theme is light, with "color.background" and "color.text" in its token files and a dark theme overriding both
    When the tokens are projected
    Then "design/css/theme-dark.css" sets both variables under "@media (prefers-color-scheme: dark)" for a root without "data-theme", and again under "[data-theme=\"dark\"]", each with "color-scheme: dark"
    And "design/css/index.css" imports "theme-dark.css" after the token groups and sets "color-scheme: light" on the root
    And "design/css/tokens.resolver.json" lists the main token files in the set "main" and a modifier "theme" whose default is "light" and whose "dark" context lists "../tokens/themes/dark/color.json"

  @integration @D.4
  Scenario: a-dark-main-theme-follows-the-device-to-an-extra-light-theme
    Given a project whose main theme is dark, with a light theme overriding "color.background"
    When the tokens are projected
    Then "design/css/theme-light.css" sets it under "@media (prefers-color-scheme: light)" and under "[data-theme=\"light\"]"
    And "design/css/index.css" sets "color-scheme: dark" on the root

  @integration @D.4
  Scenario: a-theme-the-device-does-not-name-is-applied-only-on-request
    Given a project with a theme "high-contrast" overriding "color.text"
    When the tokens are projected
    Then "design/css/theme-high-contrast.css" sets it only under "[data-theme=\"high-contrast\"]"

  @integration @E.4
  Scenario: the-shadcn-maps-dark-class-switches-the-dark-theme
    Given a project with the shadcn map and a dark theme
    When the tokens are projected
    Then the dark theme's selector list in "design/css/theme-dark.css" also holds ".dark"

  @integration @E.4
  Scenario: a-project-with-one-theme-projects-as-before
    Given a project with token files and no theme folders
    When the tokens are projected
    Then no theme CSS is written, and "design/css/tokens.resolver.json" has the set "main" and no modifiers

  @integration @D.4
  Scenario: the-colour-generator-writes-the-main-palette-and-the-other-theme
    Given the colour generator with the theme "dark" and write on
    When it runs
    Then the proposal holds "tokens/color.json" with the dark palette and "tokens/themes/light/color.json" with the light palette
    And applying the proposal puts both under "design/tokens/"

  @integration @B.4
  Scenario: the-theme-scan-reads-dark-declarations-into-the-dark-theme
    Given a stylesheet setting "--color-bg" on ":root" and again under ".dark" and under "@media (prefers-color-scheme: dark)"
    When sync creates a proposal
    Then the proposal holds the dark value in "tokens/themes/dark/" for the same path
    And a dark declaration for a name the root does not set is skipped as "not in the main theme"

  @integration @E.1
  Scenario: context-gives-each-themes-value
    Given a project with a dark theme overriding "color.background"
    When context answers for a job about the background
    Then the token's answer holds its main value and, under "themes", its dark value
