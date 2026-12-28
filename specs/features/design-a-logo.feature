Feature: Design a logo
  A person starting a brand asks for a logo. A `logo` medium entry says where a mark is met and what a good one does,
  the `design-logo` skill gets three ideas that differ in kind, the person's choice and a set of files, the brand
  guidelines show each version, and the check refuses letters that still need a font. The search, the board and the
  check are real; whether a mark is any good is the trial's and the owner's read. Swash's own.

  @integration @M.5
  Scenario: finds-how-to-design-a-logo
    Given a request for a logo for a repair shop
    When Claude looks up its medium
    Then it gets the logo entry, with a success to judge by

  @integration @F.5
  Scenario: shows-the-chosen-logo-in-the-brand-guidelines
    Given a chosen logo saved with its full, symbol, one-color and on-dark versions
    When the board is made
    Then the guidelines show each version on a ground it is allowed on

  @integration @M.5
  Scenario: refuses-a-logo-whose-letters-need-a-font
    Given a logo file with live text in it
    When the design is checked
    Then the file and the text are reported, with what to do instead
