Feature: Swash names what it writes into a project
  As a person adopting Swash, I want what it writes into my project to carry its own name, so that my project's
  files say which tool they belong to. The settings file is design/swash.json, artifacts carry data-swash-*
  attributes, token files $extensions.swash, and the pages Swash writes use swash-* classes and variables
  (ADR 0024). A project that still has the earlier names is told once what to rename, and they are not read. Files Swash
  generated under the earlier names stop nothing: they are out of date, and the tools that write them replace them.
  Serves H.1 and A.3.

  @integration @H.1
  Scenario: writes-only-swash-names-into-a-new-project
    Given an empty project
    When a system is applied and the board and kit are written
    Then the project holds design/swash.json, and no file it wrote contains "prism"

  @integration @H.1
  Scenario: tells-a-project-with-the-old-names-what-to-rename
    Given a project with design/prism.json and artifacts with data-prism attributes
    When it is checked
    Then the result says once that these are the earlier names, gives the renames, and reads neither

  @integration @H.1
  Scenario: old-generated-files-do-not-stop-a-check
    Given a project whose only earlier names are in files Swash generated
    When it is checked
    Then the check runs and says which files are out of date and how to write them again
