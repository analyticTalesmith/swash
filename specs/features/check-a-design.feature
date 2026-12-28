Feature: Check a design
  Before Claude shows a design, it opens the running page in its own browser at each width and runs the plugin's
  design check on it. The check names each problem it finds (low contrast, tiny text, text that collides or is
  cut off, a heading with nothing under it, a page that throws or a chart that draws nothing, an edge a few pixels
  off a line others share, corners that don't fit what a box holds) with the element and a fix. Any finding means the
  page is not done, except corners, which are advice.

  @unit @G.5
  Scenario: names-each-kind-of-problem
    Given fixture designs, one per problem and one clean
    When the check runs on each
    Then it names the problem and its element in each faulty design, and passes the clean one

  @system @G.8
  Scenario: finds-a-page-that-throws-on-load
    Given a page whose script throws on load
    When the rendered checks run
    Then there is a "page-errors" finding with the error message

  @system @G.8
  Scenario: finds-an-empty-chart
    Given a page with an svg chart that draws no marks
    When the rendered checks run
    Then there is a "page-errors" finding naming the chart

  @system @G.9
  Scenario: finds-an-edge-just-off-a-shared-line
    Given three cards whose left edges are at 24px and a fourth at 26px
    When the rendered checks run
    Then there is a "near-alignment" finding for the fourth card naming the line at 24px

  @system @G.9
  Scenario: leaves-a-deliberate-offset-alone
    Given an element offset by 16px from its neighbours' line
    When the rendered checks run
    Then there is no "near-alignment" finding for it

  @unit @G.8
  Scenario: tells-claude-to-read-the-console-too
    Given the skills that run the design check in Claude's own browser
    When their text is read
    Then each tells Claude to read the console for errors as well, since a page opened that way has no recorder

  Rule: A container's corners come from what it holds, plus the space between (card corners-grow-from-the-inside)

    @unit @G.3
    Scenario: finds-corners-that-do-not-fit
      Given a button with 8px corners, 8px inside a card that also has 8px corners
      When the page is checked
      Then the card is reported, and 16px is suggested

    @unit @G.3
    Scenario: works-outward-through-every-layer
      Given an 8px button in a 16px card in a 24px tray, each with 8px of space
      When the page is checked
      Then nothing is reported

    @unit @G.3
    Scenario: stops-at-the-largest-corner
      Given a system whose largest corner is 24px, and a button with 16px corners 12px inside a card with 24px corners
      When the page is checked
      Then nothing is reported

    @unit @G.3
    Scenario: leaves-a-square-container-square
      Given a square card holding a rounded button
      When the page is checked
      Then nothing is reported
