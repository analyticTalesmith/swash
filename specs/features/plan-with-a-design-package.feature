Feature: Plan an app with a design package
  Before it builds, Claude writes what a complete version of the app does into design/ in the user's repo:
  what the product is for, the stories with acceptance criteria, the coverage of every action by every input
  plus every state, and the definition of done. A deterministic package check says whether the package is well
  formed, so the build can rely on its ids.

  @unit @B.5
  Scenario: accepts-a-well-formed-package
    Given a design folder with product, stories, coverage and done files that follow the format
    When the package check runs
    Then it reports no problems
    And it lists every story and acceptance criterion id

  @unit @B.5
  Scenario: refuses-a-story-without-acceptance-criteria
    Given a story "S-B2 Select a range" with no criteria under it
    When the package check runs
    Then it names S-B2 and says it has no acceptance criteria

  @unit @B.5
  Scenario: refuses-duplicate-criterion-ids
    Given two criteria both numbered S-C2.3
    When the package check runs
    Then it names S-C2.3 and both places it appears

  @unit @B.5
  Scenario: refuses-a-coverage-cell-left-blank
    Given a coverage row for "Rename" whose touch cell is empty
    When the package check runs
    Then it names the row and the column, and says each cell must be open, n/a or later

  @unit @B.5
  Scenario: refuses-a-done-file-without-success-and-failure
    Given a done file with a checklist but no "What success looks like" section
    When the package check runs
    Then it names the missing section

  @unit @B.5 @C.1
  Scenario: refuses-a-malformed-pattern-citation
    Given a criterion citing "pattern: tree view" instead of a pattern id
    When the package check runs
    Then it names the criterion and says citations use the library's ids

  @unit @B.5 @G.4
  Scenario: requires-the-grounding-section-to-say-what-was-not-looked-up
    Given a package whose stories cite no pattern ids
    And no "Grounding" section in product.md saying why
    When the package check runs
    Then it says the package must list what it could not ground in the pattern library

  @integration @B.5 @C.1
  Scenario: cites-library-patterns-when-connected
    Given the plugin connected to a local Swash server with the knowledge tools
    When the skill writes stories for a sidebar tree
    Then the tree's keyboard criteria cite the tree-view pattern's id
    And the server's logs show the knowledge calls and none of the user's file contents

  @integration @B.5 @G.4
  Scenario: writes-an-ungrounded-package-when-the-server-is-unreachable
    Given the plugin with no reachable Swash server
    When the skill writes the package
    Then the package check passes
    And the Grounding section says no patterns were looked up and why

  # Run by hand at review: CI has no Claude Code.
  @system @A.3
  Scenario: lists-the-skill-after-install
    Given a clean Claude Code profile with swash installed from this repo's marketplace
    When the developer lists the plugin's skills
    Then the design-package skill is listed

  # Run by hand at review (one headless run on the Drive brief).
  @acceptance @B.5 @H.2
  Scenario: writes-a-package-the-owner-accepts
    Given the Drive brief from the object-model spike
    When the developer asks Claude to plan the app with the design-package skill
    Then design/ holds the four files and the package check passes
    And Claude asks the developer to accept the package before building
