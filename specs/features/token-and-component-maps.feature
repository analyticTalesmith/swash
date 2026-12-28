Feature: Token and component maps
  As a developer building on my design system, I want Claude to find the right token and component by the job
  before it writes code, and to know when one already exists, so that it never picks a colour by its look,
  types a raw value, or invents a component the system already has. Serves Build on-system.
  The project tool writes two generated YAML files beside the CSS when the design folder has token files:
  design/maps/tokens.yaml (one entry per token, by type: its job) and design/maps/components.yaml (one entry per
  component entry). Neither holds a value, so each reads the same in every theme. (Changed 2026-12-15 from
  markdown tables, TOKEN-MAP.md and COMPONENT-MAP.md, with the owner's yes: YAML is shorter to read and exact to
  parse.) The generated-files check
  keeps them current (its stale-map scenario is in check-generated-files.feature).

  @integration @E.1
  Scenario: writes-a-token-map-by-job
    Given a design folder whose colour tokens "primary" and "on-primary" have descriptions
    When the project tool runs
    Then design/maps/tokens.yaml has an entry for "primary" with its CSS variable, "on-primary" as its text and its description
    And the map holds no colour value

  @integration @E.4
  Scenario: names-the-tailwind-class-when-the-tailwind-map-is-on
    Given a design folder whose settings turn the Tailwind map on
    When the project tool runs
    Then each token map entry names the token's Tailwind name

  @integration @E.1
  Scenario: lists-tokens-with-no-job-written
    Given a colour token with no description
    When the project tool runs
    Then the token map lists it under "undescribed"

  @integration @E.1
  Scenario: writes-a-component-map-from-the-entries
    Given two component entries with uses, variants, states and code paths
    When the project tool runs
    Then design/maps/components.yaml has an entry for each with its use, what it is not for, variants, states and code

  @integration @E.1
  Scenario: says-what-to-do-when-there-are-no-components
    Given a design folder with tokens and no component entries
    When the project tool runs
    Then the component map lists no components and says to compose from the tokens, then propose an entry

  @integration @E.1
  Scenario: refuses-to-overwrite-a-hand-written-map
    Given a hand-written design/maps/tokens.yaml with no generated header
    When the project tool runs
    Then it stops before writing anything and names the file
