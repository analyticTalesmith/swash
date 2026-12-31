Feature: Check each theme
  A project's extra themes (design/tokens/themes/<name>/) are checked as well as its main theme: a colour only
  a theme gives is still a token, and rendered checks run in each theme.
  From Prism's themes.feature at e84c223, the scenarios design-module handed to checks-module.

  @integration @G.2
  Scenario: matches-a-colour-only-the-dark-theme-gives-to-its-token
    Given a project with a dark theme whose "color.background" is "#17191d", and a stylesheet using "#17191d"
    When the stylesheet is checked
    Then the off-system colour finding gives the exact fix "var(--color-background)", as for a value the main theme holds

  @integration @G.3
  Scenario: renders-each-theme-in-the-render-plan
    Given a project whose main theme is light, with a dark theme, and one HTML page
    When the project is checked
    Then the render plan lists the themes "light" and "dark", in that order
    And where no browser can start, evidence for the page at each width in each theme is accepted, and evidence naming a theme the project does not have is refused

  @system @G.3
  Scenario: reports-low-contrast-in-the-dark-theme-as-a-finding-of-its-own
    Given a page using the token variables, whose text passes contrast in light and fails in the dark theme
    When the page is rendered and verified in each theme
    Then there is one contrast finding, naming the dark theme
