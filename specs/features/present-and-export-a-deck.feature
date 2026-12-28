Feature: Present a deck and export it to PowerPoint
  A deck opened at #present fills the screen one slide at a time, steps its builds by key, shows the slide number
  and opens a speaker view with the notes and the next slide. The same deck exports beside its PDF as a .pptx that
  opens in PowerPoint, Keynote or Google Slides: one slide per slide, the kit's fonts and colours as the file's
  theme, text as editable text, notes as speaker notes, and a report of any slide exported as a picture. Opening
  the file in those programs is a manual check. ADR 0018.

  @system @E.6
  Scenario: presents-a-deck-with-speaker-notes
    Given a built deck with notes on its slides
    When it is opened at #present
    Then the first slide fills the screen and the speaker view shows its notes and the next slide

  @system @E.3
  Scenario: exports-a-deck-to-powerpoint
    Given a built deck of five slides
    When the deck is exported
    Then a .pptx with five slides opens, its titles are editable text and its notes are speaker notes

  @system @E.3
  Scenario: reports-a-slide-exported-as-a-picture
    Given a slide whose layout has no native PowerPoint form
    When the deck is exported
    Then the report names that slide as exported as a picture
