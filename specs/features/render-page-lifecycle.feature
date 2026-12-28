Feature: Render page lifecycle
  Rendering a large plan releases each page as soon as it has been measured.
  From Prism's render-page-lifecycle.feature at e84c223.

  @unit @G.3
  Scenario: closes-each-page-before-opening-the-next
    Given a render plan with two pages
    When the browser renders the plan
    Then each page is closed before the next opens
