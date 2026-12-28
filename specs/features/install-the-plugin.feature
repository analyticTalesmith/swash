Feature: Install the Swash plugin
  A developer installs the Swash plugin once, and Claude Code loads its skills, hooks and its local server. A check
  in npm run check refuses a plugin that would fail to load, that runs package code on the user's machine, or that
  declares a connector to a server it does not run itself (ADR 0021).

  @unit @A.3
  Scenario: accepts-a-well-formed-plugin
    Given the plugin folder as committed
    When the plugin check runs
    Then it reports no problems

  @unit @A.3
  Scenario: refuses-a-skill-without-a-description
    Given a skill whose SKILL.md front matter has a name but no description
    When the plugin check runs
    Then it names the skill and the missing field

  @unit @A.3
  Scenario: refuses-a-hook-that-points-at-a-missing-script
    Given hooks.json names a command under the plugin root that does not exist
    When the plugin check runs
    Then it names the hook event and the missing file

  @unit @A.3
  Scenario: refuses-a-plugin-script-that-imports-a-package
    Given a script under plugin/ that imports anything other than a node: built-in or a relative file
    When the plugin check runs
    Then it names the script and the import

  @unit @A.3
  Scenario: lists-the-plugin-in-the-repo-marketplace
    When the repo's marketplace file is read
    Then it lists one plugin named "swash" from "./plugin", and the plugin's own file is named "swash"

  @unit @A.3
  Scenario: starts-the-local-server-from-the-plugin-folder
    When the plugin's MCP file is read
    Then its swash-local server runs node on "${CLAUDE_PLUGIN_ROOT}/dist/swash-local.js", a file the plugin holds

  @unit @A.3
  Scenario: refuses-a-server-that-runs-a-missing-file
    Given the plugin's MCP file starts a server on a file under the plugin root that does not exist
    When the plugin check runs
    Then it names the server and the missing file

  @unit @A.3
  Scenario: refuses-a-plugin-that-declares-a-remote-connector
    Given the plugin's connector file declares a server whose address is not on this machine
    When the plugin check runs
    Then it fails and names that connector

  @unit @A.3
  Scenario: passes-a-plugin-with-only-the-local-server
    Given the plugin's connector file declares only the local server, run with node from the plugin's own folder
    When the plugin check runs
    Then it passes

  @unit @A.3
  Scenario: refuses-an-unquoted-plugin-root-path
    Given a skill with a command that uses the plugin root path unquoted
    When the plugin is checked
    Then the check names the file and line

  @unit @A.3
  Scenario: refuses-a-card-id-in-shipped-text
    Given a skill file that names a card id
    When the plugin is checked
    Then the check names the file and line

  @unit @A.3
  Scenario: refuses-a-plugin-version-that-differs-from-the-package
    Given the plugin manifest and the root package name different versions
    When the plugin check runs
    Then it fails and names both versions

  # Run by hand at review: CI has no Claude Code. The test excludes @system.
  @system @A.3
  Scenario: installs-from-the-repo-marketplace
    Given a clean Claude Code profile
    When the developer adds this repo's marketplace and installs swash
    Then the swash-local MCP server is listed, and no other
