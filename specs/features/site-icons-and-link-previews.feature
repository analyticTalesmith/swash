Feature: Finish a site for tabs, home screens and shared links
  A site is met first as a tab, a home-screen icon or a link in a chat. A `site-identity` medium entry says what the
  icon and the link picture each do and at what sizes, the `design-social-image` skill draws them, the export writes
  every icon file, and the check reads each page's tags as the service that draws the preview does. The search, the
  export and the check are real; whether an icon is any good is the trial's and the owner's read. Swash's own.

  @integration @M.5
  Scenario: finds-how-to-make-an-icon-and-a-link-picture
    Given requests for a favicon and for an image for shared links
    When Claude looks up each medium
    Then each gets the entry on them, with today's sizes and a success to judge by

  @unit @E.3
  Scenario: exports-every-icon-size-from-its-drawing
    Given an icon drawn for small sizes and one with home-screen margins
    When they are exported
    Then each file the entry lists is written at its size, the small ones from the small drawing

  @integration @E.3
  Scenario: reports-a-page-that-shares-badly
    Given a page with no link picture and one whose picture's address is relative
    When the site is checked
    Then both pages are named with the tag to fix
