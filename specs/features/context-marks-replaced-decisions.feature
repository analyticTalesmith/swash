Feature: The context tool marks a replaced decision
  As a developer whose Claude builds from the project's design records, I want the decisions the context tool
  lists to say which ones were replaced, so that a page follows the choice that stands and not one I changed my
  mind about. A replaced decision carries replacedBy, the id of the note at the end of its chain, and is still
  listed, after the current ones. Notes that replace each other in a loop are not marked (see
  replaced-decision-notes.feature). Serves M.7 and A.3.

  @unit @M.7
  Scenario: marks-a-replaced-decision-in-the-context-answer
    Given decision note B supersedes decision note A, and both touch the same file
    When the context tool is asked about that file
    Then A carries replacedBy "B", B carries no replacedBy, and B is listed before A

  @unit @M.7
  Scenario: points-a-replaced-decision-at-the-end-of-its-chain
    Given note C supersedes note B, which supersedes note A, all touching the same file
    When the context tool is asked about that file
    Then A and B both carry replacedBy "C"

  @unit @A.3
  Scenario: leaves-decisions-nothing-replaces-unmarked
    Given decision notes that supersede nothing and are superseded by nothing
    When the context tool is asked about their files
    Then none carries replacedBy and the answer is as before
