Feature: Make a brand's printed pieces
  A person hands over a card, posts a letter or puts a box on a shelf, and someone holds it, turns it over and opens
  it. A `printed-piece` medium entry says what each piece owes the hands it is in, the `design-social-image` skill
  makes it at its real size with its cuts and folds drawn apart from the art, the export prints it, and the check keeps
  words clear of them. The search, the export and the check are real; whether a piece is any good is the trial's and the
  owner's read. Swash's own.

  @integration @M.5
  Scenario: finds-how-to-design-a-printed-brand-piece
    Given requests for a business card and for a product box
    When Claude looks up each medium
    Then each gets the printed pieces entry, and a request for an event flyer still gets the poster entry

  @unit @E.3
  Scenario: prints-both-sides-of-a-card-at-its-real-size
    Given a two-sided card of 3.5 by 2 inches with artwork past the edge
    When it is exported as a PDF
    Then the PDF has two pages, each at that size plus the extra on every side

  @integration @E.3
  Scenario: reports-words-too-near-a-cut-or-fold
    Given a box layout with a word crossing a marked fold and another too near the cut
    When it is checked
    Then both words are reported with their panel
