Feature: Standalone and composable
  As a developer, I want Swash's local server to work with none of Aperture, Figma or Storybook installed, and
  beside each without conflict, so that adopting it needs nothing else and breaks nothing I already use.

  @integration @A.3
  Scenario: needs-none-of-aperture-figma-or-storybook
    Then no Swash package depends on a package named for Aperture, Figma or Storybook
    And the built local server imports none

  @system @A.3
  Scenario: works-beside-storybook-figma-and-agent-instructions
    Given a project with a Storybook set-up with a story, a Figma variables export, and agent instructions in "AGENTS.md" and "CLAUDE.md"
    When the local command line runs a tool in it
    Then it succeeds
    And every file in the project is byte for byte as it was
