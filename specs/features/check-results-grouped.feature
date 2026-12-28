Feature: Check results group repeated findings
  As Claude reading a check result, I want findings grouped by rule and file, so that a real project's result does
  not spend most of the context on copies of the same advice. Serves Build on-system, Check and Verify.
  Nothing is lost: each place keeps its value and what to use there, the total counts every finding, and the full
  list is there when asked for.

  @unit @G.2
  Scenario: groups-findings-by-rule-and-file
    Given a stylesheet with 57 literal colors, each equal to a token
    When the code is checked
    Then the result has one entry for that file and rule, listing each of the 57 places with its value and the token to use there, and the total at the top counts all 57

  @unit @G.2
  Scenario: gives-a-lone-finding-whole
    Given a stylesheet with one literal color equal to a token
    When the code is checked
    Then the finding comes on its own, with its message and its fix

  @unit @G.4
  Scenario: summarises-what-was-read-and-skipped
    Given a project with files of several formats, one of them a file that does not parse
    When the code is checked
    Then the coverage counts the files read by format and the files skipped by reason, and names the file that does not parse

  @unit @G.3
  Scenario: reports-a-finding-once-when-both-themes-match
    Given a page whose light and dark renders give the same finding at the same place
    When it is verified
    Then the finding is reported once, marked for both themes

  @unit @G.4
  Scenario: lists-every-finding-when-asked
    Given a result with grouped findings
    When check is called asking for every finding
    Then each finding is listed on its own with its message and fix, and the coverage lists every file read and skipped
