Feature: Expression sets
  @unit @G.2
  Scenario: a-range-and-a-set-validate-and-project
    Given expression tokens with a tilt range and shape set
    When the expression tokens are parsed and projected
    Then the tokens are valid and their CSS has units
  From Prism's expression-sets.feature at e84c223.

  @unit @G.2
  Scenario Outline: invalid-expression-groups-are-reported
    Given an invalid expression group "<case>"
    When the expression tokens are parsed
    Then the expression group has a problem
    Examples:
      | case |
      | missing |
      | extra |
      | mixed |
      | reversed |
      | property |
      | colour property |

  @integration @G.2
  Scenario Outline: governed-values-are-checked
    Given expression tokens with a tilt range and shape set
    When the expression value "<declaration>" is checked in a <format> file
    Then the expression finding is "<message>"
    Examples:
      | format | declaration | message |
      | CSS | rotate: 3deg | none |
      | CSS | rotate: 10deg | rotate: 10deg is outside expression.tilt (-6deg to 6deg) |
      | CSS | border-radius: 8px | none |
      | CSS | border-radius: 3px | border-radius: 3px is not in expression.shape (0, 8px, 999px) |
      | CSS | rotate: var(--expression-tilt-min) | none |
      | CSS | transform: rotate(10deg) | rotate: 10deg is outside expression.tilt (-6deg to 6deg) |
      | HTML | rotate: 10deg | rotate: 10deg is outside expression.tilt (-6deg to 6deg) |
      | HTML | border-radius: 8px | none |

  @integration @G.2
  Scenario: no-expression-file
    When rotate without expression tokens is checked
    Then there is no expression finding
