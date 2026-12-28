Feature: Check that content fits
  @unit @G.3
  Scenario Outline: reports-content-that-does-not-fit
    Given a snapshot with "<case>"
    When content fits is checked
    Then the finding is "<selector>" with "<message>"
  From Prism's check-content-fits.feature at e84c223.

    Examples:
      | case | selector | message |
      | page wider | html | the page is wider than the screen at 390px |
      | page fits | none | none |
      | clipped overflow | #clip | cuts off its content |
      | clipped fits | none | none |
      | ellipsis | none | none |
      | visible overflow | none | none |
      | ancestor overflow | #clip | cuts off its content |
      | decoration overflow | none | none |
