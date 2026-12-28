Feature: Context finds work and gaps
  Context finds relevant decisions and feedback and reports missing design facts. From Prism's
  context-work-and-gaps.feature at e84c223, with small projects in place of Prism's sample projects.

  @integration @H.1
  Scenario: finds-decisions-and-feedback-by-job
    Given a project with a decision note on the home page's layout and an open feedback note on removing every member
    When context searches the project by the jobs "why this layout for the home page" and "remove every member"
    Then it finds the layout decision and the matching open note

  @integration @H.1
  Scenario: lists-work-in-flight
    Given a project with an open, a changed and an accepted feedback note
    When context lists work in flight
    Then it lists the two unfinished notes, newest first

  @integration @H.3
  Scenario: reports-new-completeness-gaps
    When context reads a sparse component and token
    Then it reports state, contract, reference, token and brief gaps
