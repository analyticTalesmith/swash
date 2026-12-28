Feature: Displayable token colours
  Colour tokens should describe colours screens can show.
  From Prism's token-colour-displayable.feature at e84c223.

  @integration @G.2
  Scenario: reports-an-out-of-range-colour-token-at-its-value
    Given a token file with an out of range teal and an in range white
    When the project is checked for displayable colours
    Then teal is reported at its value with the displayed colour and no fix
