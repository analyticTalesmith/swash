Feature: A replaced decision note reads as replaced
  As a person reading a project's design decisions, I want a decision that was replaced to read as replaced, so
  that I can tell which choice stands without opening every note. A decision note may name the note it replaces
  in `supersedes`; the old note's file is never edited, so the replacement is read from the newer note and the
  record stays as written. Serves M.7, understanding the calls that shape the design, and D.3, choosing.

  @unit @M.7
  Scenario: reports-a-supersedes-that-names-no-note
    Given a decision note whose supersedes names an id no note in design/ has
    When validate-design runs
    Then it reports the note's file and the missing id

  @unit @M.7
  Scenario: reports-two-notes-replacing-the-same-note
    Given two decision notes that both supersede the same note
    When validate-design runs
    Then it reports both notes and the note they both claim to replace

  @unit @M.7
  Scenario: reads-a-chain-of-replaced-notes
    Given note C supersedes note B, which supersedes note A
    When the decision notes are read
    Then A and B read as replaced and C as current, and no note's file is changed

  @integration @D.3
  Scenario: shows-a-replaced-note-with-a-link-to-its-replacement
    Given a project whose decision notes include one that another note supersedes
    When the board is written
    Then the replaced note is shown as replaced, with a link to the note that replaced it

  @unit @M.7
  Scenario: reports-notes-that-replace-each-other-in-a-loop
    Given two decision notes that each supersede the other
    When validate-design runs
    Then it reports each note with the notes in the loop
    And reading the notes marks neither as replaced

  @integration @D.3
  Scenario: shows-an-option-as-chosen-by-the-note-that-replaced-its-decision
    Given a layout chosen by a decision note that a newer note replaces, and the newer note chooses no option
    When the board is written
    Then the layout is marked "Chosen" by the newer note, with the newer note's reason

  @integration @D.3
  Scenario: moves-the-choice-to-the-option-the-replacing-note-chooses
    Given a layout chosen by a decision note that a newer note replaces, and a second layout the newer note chooses
    When the board is written
    Then the second layout is marked "Chosen" by the newer note and shown first
    And the first layout is marked "Not chosen"
