Feature: Check that generated files are current
  The project tool writes CSS variables, framework maps, a resolver and the token and component maps from
  design/tokens and design/components, and a DESIGN.md at the repo root. A generated file
  that no longer matches the tokens fails the check, so the code never runs on stale tokens. Generated pages
  (the board and its previews) are judged by the stamp of their inputs, in stress-previews.feature.
  From Prism's project-tokens.feature (the rule "A stale generated file fails the check") and themes.feature
  ("A stale theme file or resolver fails the check") at e84c223. "Exits with 1 on a stale file" stays behind:
  the local command line answers a check with its verdict and exit code 0.

  @integration @G.2
  Scenario: passes-a-project-whose-generated-files-are-current
    Given a projected project with a colour token file
    When the project is checked
    Then there is no finding for "generated-files-current"
    And the coverage lists "design/css/color.css" as read with the format "generated-css"

  @integration @G.2
  Scenario: reports-a-generated-file-that-no-longer-matches-the-tokens
    Given a projected project whose colour token is changed afterwards
    When the project is checked
    Then there is a finding for "generated-files-current" in "design/css/color.css" saying "is stale"

  @integration @G.2
  Scenario: reports-a-generated-file-that-is-missing
    Given a project with a colour token file that was never projected
    When the project is checked
    Then there is a finding for "generated-files-current" in "design/css/index.css" saying "is missing"

  @integration @G.2
  Scenario: reports-a-generated-file-that-is-no-longer-produced
    Given a projected project with the map "shadcn" that is then switched off in the settings
    When the project is checked
    Then there is a finding for "generated-files-current" in "design/css/shadcn.css" saying "is no longer produced"

  @integration @G.4
  Scenario: skips-a-hand-written-file-in-the-generated-folder
    Given a projected project with a hand-written "design/css/extra.css"
    When the project is checked
    Then the coverage lists "design/css/extra.css" as skipped with the reason "not a generated file"

  @integration @G.2
  Scenario: a-stale-theme-file-or-resolver-fails-the-check
    Given a projected project with a dark theme
    When a dark theme value changes and the project is checked without projecting
    Then "design/css/theme-dark.css" is reported stale by "generated-files-current"
    When a new token file is added and the project is checked without projecting
    Then "design/css/tokens.resolver.json" is reported stale

  @integration @G.2
  Scenario: reports-a-stale-map
    Given a projected project whose token description is changed afterwards
    When the project is checked
    Then there is a finding for "generated-files-current" in "design/maps/tokens.yaml" saying "is stale"

  @integration @G.2
  Scenario: reports-a-stale-design-md
    Given a projected project whose primary colour is changed afterwards
    When the project is checked
    Then there is a finding for "generated-files-current" in "DESIGN.md" saying "is stale"
