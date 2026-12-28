Feature: Build a deck
  A user gets a finished deck, not a direction of one: the design-deck skill plans a storytelling arc for the
  deck's type (pitch, teaching, report, corporate) and for a talk or reading alone, writes one self-contained HTML
  deck at the slide canvas of 1920 by 1080, checks every slide, and exports a PDF with one slide per page. The
  skill needs a Claude session, so the deck is checked on the committed output of real runs. From Prism's build
  skill (e84c223), with the arc and the export new.

  @integration @E.6
  Scenario: builds-a-deck-with-an-arc
    Given the committed output of one real design-deck run for a pitch deck
    When it is checked
    Then each slide is 1920 by 1080 with nothing spilling, the arc names each slide's job, and a PDF holds one page per slide

  @integration @E.6
  Scenario: builds-a-report-deck-to-read-alone
    Given the committed output of one real design-deck run for a report deck to be read alone
    When it is checked
    Then each slide is 1920 by 1080 with nothing spilling, the arc names each slide's job, and a PDF holds one page per slide
