Feature: A clean install of the plugin works
  Claude Code installs the plugin by copying only its folder and installing its dependencies there. A copy of the
  plugin folder alone, with its dependencies installed the way Claude Code installs them, starts its server as the
  connector file says, answers every tool, and writes only into the project it was started in (ADR 0021).

  @system @A.3
  Scenario: installs-the-plugins-dependencies-within-the-time-limit
    Given a copy of only the plugin folder with no dependencies installed
    When its dependencies are installed from its lockfile, with install scripts off
    Then the install finishes within 60 seconds and the server starts from that copy

  @system @A.3
  Scenario: answers-every-tool-from-a-copy-of-the-plugin-alone
    Given a copy of only the plugin folder, and an empty project folder
    When the local server is started as the connector file says and each tool is called with its example input
    Then every tool listed answers without an error, and the list matches the tool registry

  @system @A.3
  Scenario: writes-a-design-folder-into-an-empty-project
    Given a copy of only the plugin folder, and an empty project folder
    When a system is generated and applied there through the server
    Then the project has a design folder and the generated CSS, and nothing is written outside the project folder

  @integration @G.3
  Scenario: renders-pages-in-a-project-with-no-playwright-of-its-own
    Given a project with no package.json and an installed Edge or Chrome
    When verify renders a page from the plugin as installed
    Then it renders with the plugin's own playwright-core and returns the rendered findings
