Feature: Check contrast
  As an agent designing for a user, I check whether a text colour on a background meets a contrast floor,
  so that "looks fine" becomes "passes", and I get the nearest passing colour when it does not.

  @acceptance @D1
  Scenario: reports-the-wcag-ratio-for-a-pair
    Given the colours "black" on "white"
    When the agent checks contrast through the REST API
    Then the WCAG ratio is 21
    And the pair passes the "4.5" floor

  @acceptance @D1
  Scenario: suggests-the-nearest-passing-text-colour
    Given the colours "#aaaaaa" on "#ffffff"
    When the agent checks contrast with a fix for the text colour
    Then the pair does not pass the "4.5" floor
    And the suggested text colour reaches 4.5 on "#ffffff"

  @integration @D1
  Scenario: refuses-input-that-is-not-a-colour
    Given the colours "blurple-ish" on "#ffffff"
    When the agent checks contrast through the REST API
    Then the call is refused as invalid input naming the field "fg"
