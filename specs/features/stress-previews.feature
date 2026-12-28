Feature: Stress previews
  A saved page gets four stress previews (long, empty, translated and right-to-left content), so a design is
  seen with content it was not drawn for. This module transforms the content and checks the previews; the
  module that writes the board's pages writes them.
  From Prism's stress-previews.feature at e84c223. Its two scenarios about writing the previews ("Project saved
  pages as stress previews" and the removal half of "Stress pages are checked and removed") belong with the
  module that writes them; the stale-preview scenarios are Swash's own (a page is judged by its stamp).

  @unit @G.3
  Scenario Outline: transform-content-deterministically
    Given a small page with sample content
    When it is transformed for "<case>"
    Then the "<case>" content is stressed and repeatable

    Examples:
      | case       |
      | long       |
      | empty      |
      | translated |
      | rtl        |

  @integration @G.3
  Scenario: plans-stress-pages-at-their-saved-page-s-widths
    Given a saved page at the width 390 and its four stress previews
    When the project is checked
    Then the render plan includes its stress pages at the width 390

  @integration @G.2
  Scenario: passes-a-stress-page-whose-saved-page-is-unchanged
    Given a saved page and its four stress previews
    When the project is checked
    Then there is no "generated-files-current" finding

  @integration @G.2
  Scenario: reports-a-stress-page-whose-saved-page-changed
    Given a saved page and its four stress previews
    And the saved page is changed afterwards
    When the project is checked
    Then each stress preview has a "generated-files-current" finding saying "is stale"

  @integration @G.2
  Scenario: reports-a-stress-page-whose-saved-page-is-gone
    Given a saved page and its four stress previews
    And the saved page is deleted and taken off the list afterwards
    When the project is checked
    Then each stress preview has a "generated-files-current" finding saying "is no longer produced"

  @integration @G.2
  Scenario: reports-a-generated-page-with-no-stamp
    Given a saved page and a stress preview with the generated header and no stamp
    When the project is checked
    Then the preview has a "generated-files-current" finding saying "does not say what it was made from"
