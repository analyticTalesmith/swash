Feature: Write the design files in their format
  As Claude writing a component entry, an interface contract, a user flow or a feedback note, I want its format
  written in what the plugin ships, so that the first write is right instead of being learned from the errors.

  @integration @E.1
  Scenario: accepts-the-example-each-format-reference-gives
    Given the example in each shipped format reference
    When the design folder holding it is checked
    Then the check reports no format finding for it
