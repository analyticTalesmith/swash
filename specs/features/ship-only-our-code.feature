Feature: The plugin ships only Swash's own code
  The plugin carries only code Swash wrote, compiled from this repo. Every outside package it uses is listed in
  plugin/package.json at an exact version and installs from npm when Claude Code installs the plugin, so each reaches
  the user from npm under its own licence (ADR 0021). A check in npm run check refuses an import the plugin does not
  declare, a declared package nothing imports, and a copyleft or unknown licence in the plugin's dependency tree.

  @integration @A.3
  Scenario: compiles-only-our-code-into-the-plugin
    Given the plugin built from the current source
    When its compiled files are read
    Then none contains an outside package's code, and each outside package it imports is listed in the plugin's package file at an exact version

  @integration @A.3
  Scenario: refuses-a-dependency-with-a-copyleft-licence
    Given the plugin's installed dependency tree with one package whose licence is GPL-3.0 only
    When the licence check runs
    Then it fails and names the package and its licence

  @integration @A.3
  Scenario: refuses-an-import-the-plugin-does-not-declare
    Given a compiled file that imports a package missing from the plugin's package file
    When the check runs
    Then it fails and names the package and the file
