Feature: Resolve rule layers
  A developer's own rules in design/rules/ tighten or add to Swash's shipped rules, so every check holds the
  project to its own numbers while the floors stay safe. This module validates and resolves the layers; the
  checks that apply them come with the checks module.
  From Prism's resolve-rule-layers.feature at e84c223, the scenarios about validating and resolving layers.

  @unit @G.2
  Scenario: replaces-the-guidance-of-an-overridden-rule
    Given the shipped rules and a rule layer file that changes only the guidance of "text-size-relative"
    When the layers are resolved
    Then the effective "text-size-relative" has the project's guidance and the shipped params
    And it comes from the "project" layer

  Rule: Floors only tighten

    @integration @G.2
    Scenario Outline: refuses-a-loosened-floor
      Given a rule layer file for "<rule>" setting <param> to <value>
      When the design folder is validated
      Then it fails with a problem in "design/rules/<rule>.yaml" at "<field>"
      And the problem message says it loosens the floor rule

      Examples:
        | rule                  | param             | value          | field                   |
        | text-size-relative    | minimumRem        | 0.5            | params.minimumRem       |
        | text-size-relative    | allowedUnits      | [rem, px]      | params.allowedUnits.1   |
        | text-contrast-minimum | normalRatio       | 3              | params.normalRatio      |
        | text-contrast-minimum | largeTextPx       | 20             | params.largeTextPx      |
        | touch-target-minimum  | minimumPx         | 20             | params.minimumPx        |
        | line-length-maximum   | maximumCharacters | 100            | params.maximumCharacters |

    @integration @G.2
    Scenario: accepts-an-equal-value-as-tight-enough
      Given a rule layer file for "touch-target-minimum" setting minimumPx to 24
      When the design folder is validated
      Then the validation succeeds, with "touch-target-minimum" from the "project" layer

  Rule: An override changes only params, guidance and off

    @integration @G.2
    Scenario Outline: names-the-file-and-field-of-a-bad-override
      Given a rule layer file for "text-size-relative" where <problem>
      When the design folder is validated
      Then it fails with a problem in "design/rules/text-size-relative.yaml" at "<field>" saying "<message>"

      Examples:
        | problem                             | field               | message                                |
        | the tier is changed to "style"      | tier                | is not a field an override may change  |
        | the detectors are replaced          | detectors           | is not a field an override may change  |
        | a param "maximumRem" is added       | params.maximumRem   | is not a param of text-size-relative   |
        | a param "toString" is added         | params.toString     | is not a param of text-size-relative   |
        | a param "__proto__" is added        | params.__proto__    | is not a param of text-size-relative   |
        | the minimum is the text "one"       | params.minimumRem   | must be a number                       |
        | the minimum is not a number (.nan)  | params.minimumRem   | must be a number                       |
        | the allowed units are a single text | params.allowedUnits | must be a list                         |

    @integration @G.2
    Scenario: refuses-a-new-rule-that-names-an-unknown-detector
      Given a new rule layer file whose first detector is "css-colour-magic"
      When the design folder is validated
      Then it fails with a problem in its file at "detectors.0.id"

    @integration @G.2
    Scenario: refuses-a-new-rule-whose-detector-cannot-use-its-params
      Given a new rule layer file using the detector "css-font-size-unit" with no params
      When the design folder is validated
      Then it fails with a problem in its file at "params.minimumRem" saying "is required by css-font-size-unit"

    @integration @G.2
    Scenario: refuses-a-stricter-direction-that-does-not-fit-its-param
      Given a new rule layer file for a floor rule whose number param "minimumPx" is stricter when "fewer"
      When the design folder is validated
      Then it fails with a problem in its file at "stricter.minimumPx"

    @integration @G.2
    Scenario: refuses-a-new-floor-rule-without-a-stricter-direction-for-each-param
      Given a new rule layer file for a floor rule with a param "minimumPx" and no stricter field
      When the design folder is validated
      Then it fails with a problem in its file at "stricter"

  Rule: A style or guard rule can be switched off with a reason

    @integration @G.2
    Scenario: refuses-switching-off-a-floor
      Given a rule layer file switching off "text-size-relative" because "We like small text"
      When the design folder is validated
      Then it fails with a problem in "design/rules/text-size-relative.yaml" at "off" saying "is a floor rule, which cannot be switched off"

    @integration @G.2
    Scenario: refuses-switching-off-without-a-reason
      Given a rule layer file for "gradient-text" whose off field is true
      When the design folder is validated
      Then it fails with a problem in "design/rules/gradient-text.yaml" at "off" saying "must be text"
