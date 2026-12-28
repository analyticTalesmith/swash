Feature: Dashboards stay true when their data changes
  Two trials found that dashboards made with Swash told their story well on the
  data they were built on, and slipped when it changed. The dashboard entry now asks for the page to be tried on data
  it was not built on. The search is a real check; whether a page holds up is a person's read. Swash's own.

  @integration @E.5
  Scenario: a-dashboard-request-finds-the-changed-data-rule
    Given requests for a monthly report and for a live operations page
    When Claude looks up how that screen works
    Then each finds the dashboard entry, and it asks for the page to be tried on data it was not built on
