Feature: Refuse a missing export input
  An export script given a file that does not exist says so, names the file and exits with an error, and leaves
  no PDF, PowerPoint or image behind: nobody shares a broken file by accident.

  @integration @E.6
  Scenario: refuses-a-deck-file-that-does-not-exist
    Given a path to a deck file that does not exist
    When the deck is exported
    Then it says the file was not found, exits with an error, and writes no PDF or PowerPoint file

  @integration @E.3
  Scenario: writes-nothing-when-an-export-input-is-missing
    Given each export script and an input path that does not exist
    When it runs
    Then it names the missing file and leaves no output file
