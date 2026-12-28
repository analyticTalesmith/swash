Feature: Play with a design
  As a person shaping a design, I want to nudge it and see it change at once, with sliders I asked for,
  so that I find out what I like by trying. A page never arrives with sliders, and playing with them saves nothing.

  @system @F.10
  Scenario: asks-for-sliders-by-name-and-for-ideas
    Given a home page open in the review page
    When the person asks for "calm to loud" with 5 levels and 2 more of Claude's ideas
    Then the request reaches Claude with the name, the 5 levels and the 2 ideas
    And a page nobody asked about has no sliders

  @system @F.10
  Scenario: moves-a-slider-and-sees-it-at-once
    Given a home page with a "How big the headline is" control
    When the person moves it
    Then the headline changes size with nothing saved and nothing sent

  @integration @F.10
  Scenario: refuses-a-control-that-does-nothing
    Given a page with a control that changes no part of it
    When the page is checked
    Then the control is reported by its name

  @integration @F.10
  Scenario: reports-a-range-that-breaks-the-page
    Given a control whose highest setting makes text fail contrast
    When the page is checked at both ends of the range
    Then the control and the failing text are reported

  @acceptance @F.10
  Scenario: the-kept-page-matches-what-they-saw
    Given a page with two moved controls, saved
    When Claude makes it real
    Then the project's page looks like the one the person kept
