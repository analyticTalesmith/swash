Feature: Check code against the design system
  The local check tool reads the project folder it runs in and reports where the code leaves the design system,
  with the line and the token to use. The scenario of the checks-module card; the detail is in
  check-off-system-values.feature.

  @integration @G.2
  Scenario: finds-an-off-system-colour
    Given a project with a design folder and a CSS file that types a colour no token holds
    When the check runs on that file
    Then it reports the colour with its line and the nearest token
