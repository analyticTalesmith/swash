Feature: Make designs that people meet in passing
  A person puts a poster, flyer, billboard or web ad in front of people who didn't come looking for it, so it may
  carry only what they can take in where they meet it. A `poster` medium entry says how time, distance and space
  set that, and the `design-social-image` skill makes the piece and exports it for screens or at its paper size.
  The search and the export are real checks; whether a piece works is the trial's and the owner's read. Swash's own.

  @integration @M.5
  Scenario: finds-how-to-make-a-poster
    Given a request for an event poster
    When Claude looks up its medium
    Then it gets the entry on designs seen in passing, with paper sizes and a success to judge by

  @unit @E.3
  Scenario: prints-a-poster-at-its-paper-size
    Given a poster page set for 18 by 24 inch paper with artwork past the edge
    When it is exported as a PDF
    Then the PDF is one page at that size plus the extra on every side

  @integration @M.5
  Scenario: keeps-a-feed-post-a-social-image
    Given a request for an Instagram announcement
    When Claude looks up its medium
    Then it gets the social image entry, not the poster entry
