Feature: Check with the rule layers
  A developer's own rules in design/rules/ tighten or add to Swash's shipped rules, and every check holds the
  project to the rules in effect. The design module validates and resolves the layers (resolve-rule-layers);
  these scenarios are the check applying them.
  From Prism's resolve-rule-layers.feature at e84c223, the scenarios design-module handed to checks-module.

  @integration @G.2
  Scenario: applies-the-shipped-values-when-the-project-has-no-rule-layer
    Given a project whose stylesheet sets a text size of 0.875rem
    When the project is checked
    Then there is no finding for "text-size-relative"

  @integration @G.2
  Scenario: applies-a-project-s-stricter-floor
    Given a project whose stylesheet sets a text size of 0.875rem
    And a rule layer file raising the minimum text size of "text-size-relative" to 1rem
    When the project is checked
    Then there is a finding for "text-size-relative" from the "project" layer
    And its message says the text size is below the minimum of 1rem

  @integration @G.2
  Scenario: reads-the-rule-layer-whatever-paths-are-checked
    Given a project whose stylesheet sets a text size of 0.875rem
    And a rule layer file raising the minimum text size of "text-size-relative" to 1rem
    When only the stylesheet is checked
    Then there is a finding for "text-size-relative" from the "project" layer

  @integration @G.4
  Scenario: lists-the-shipped-floor-rules-that-need-a-render
    Given a project with a page
    When the project is checked
    Then the coverage lists "text-contrast-minimum", "touch-target-minimum", "line-length-maximum" and "text-size-relative" as needing a render
    And the result is "incomplete" or has findings, never "clean"

  @integration @G.4
  Scenario: adds-a-project-s-own-judgment-rule
    Given a project with a new rule layer file for a judgment rule "brand-voice-plain"
    When the project is checked
    Then the coverage lists "brand-voice-plain" as needing a person

  @unit @G.2
  Scenario: refuses-a-shipped-rule-that-names-an-unknown-detector
    Given a shipped rule whose rendered detector is "computed-colour-magic"
    When a project is checked with it
    Then the check fails naming the rule and the detector

  Rule: A style or guard rule can be switched off with a reason

    @integration @G.4
    Scenario: switches-off-a-style-rule-and-lists-it-with-its-reason
      Given a project whose stylesheet fills a heading with a gradient
      And a rule layer file switching off "gradient-text" because "The brand mark is a gradient heading"
      When the project is checked
      Then there is no finding for "gradient-text"
      And the coverage lists "gradient-text" as switched off because "The brand mark is a gradient heading"

  Rule: Thresholds live only in rule records

    @unit @G.2
    Scenario: finds-no-typed-threshold-in-the-checks
      Given the source files of every check
      When they are scanned for numbers
      Then every number is 0, 1 or on the named allow-list

    @unit @G.2
    Scenario: names-the-file-and-line-of-a-typed-threshold
      Given a check source that compares a size with the number 44
      When it is scanned for numbers
      Then the scan reports that file, its line and the number 44
