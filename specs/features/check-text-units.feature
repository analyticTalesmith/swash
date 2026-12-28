Feature: Check text units
  As anyone building a page with an agent, I want text sizes written in px found with an exact fix,
  so that pages respect the reader's text size settings. Serves the Check group.
  From Prism's check-text-units.feature at e84c223.

  Background:
    Given the shipped rule "text-size-relative"

  @unit @G.2
  Scenario: flags-a-text-size-set-in-px
    Given a stylesheet with "font-size: 14px" on line 12
    When the static detector reads it
    Then it reports one finding for "text-size-relative" at line 12
    And the fix replaces it with "font-size: 0.875rem"

  @unit @G.2
  Scenario: flags-a-rem-size-below-the-minimum
    Given a stylesheet with "font-size: 0.5rem"
    When the static detector reads it
    Then it reports one finding for "text-size-relative" with no fix

  @integration @G.2
  Scenario: reports-incomplete-when-no-finding-remains
    Given a project whose only stylesheet sets "font-size: 1rem"
    When the project is checked
    Then the verdict is "incomplete"
    And the coverage lists "text-size-relative" as needing a render

  @integration @G.2
  Scenario: lists-files-it-cannot-read-yet
    Given a project with a stylesheet and a Vue file
    When the project is checked
    Then the coverage lists the stylesheet as read
    And the coverage lists the Vue file as skipped with the reason "no detector for this format yet"

  @integration @G.2
  Scenario: gives-the-same-output-twice
    Given a project with two stylesheets that each set a size in px
    When the project is checked twice
    Then both outputs are byte-identical

  Rule: The project boundary holds

    @integration @G.2
    Scenario: refuses-a-path-outside-the-project
      Given a project
      When a check is asked for the path "../elsewhere.css"
      Then it fails with an error naming the path
      And nothing outside the project is read

    @integration @G.2
    Scenario: refuses-a-file-system-root-as-the-project
      Given the project path is a file system root
      When the project is checked
      Then it fails with an error saying a root cannot be a project
