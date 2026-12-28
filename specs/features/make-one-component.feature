Feature: Make one component

  A person asks for one component on their own design system and works on it until it's right, without designing a
  page around it. Until they keep it, it is a mockup and says so.

  @integration @F.8
  Scenario: lists-a-component-on-its-own-page
    Given a design system and a price card mockup with its sample
    When the board is written
    Then the review page lists "Price card" under Components, with its states named, marked as a mockup

  @integration @F.8
  Scenario: reports-a-value-outside-the-system
    Given a component mockup that uses a color the system doesn't have
    When it is checked
    Then the color is reported, with the system's color for that job

  @integration @F.8
  Scenario: keeps-a-mockup-off-the-brand-kit
    Given a price card mockup and a badge that was kept
    When the board is written
    Then the brand kit draws the badge and not the price card

  @integration @F.8
  Scenario: shows-other-ways-to-do-a-part-of-a-component
    Given a price card mockup and another way to do its price
    When the board is written and the project checked
    Then the review page sets the two side by side as other ways, and the check accepts the change

  @integration @F.8
  Scenario: names-a-mockup-s-first-version-by-its-idea
    Given mockups with other ways, one marked with its idea and one not, and a kept component with other ways
    When the board is written
    Then the first of each set is named by its idea, as the first version, and as it is now

  @integration @F.8
  Scenario: counts-a-waiting-note-on-a-component
    Given a note saved on the price card and not yet acted on
    When the board is written
    Then the price card says one note is waiting

  @system @F.8
  Scenario: can-be-used-where-it-is-shown
    Given the date picker's page in the review page
    When the person opens it and picks a day with the keyboard
    Then the picked day shows in the field

  @system @F.8
  Scenario: keeps-a-component-s-script-in-its-own-frame
    Given a component whose script reaches for the page around it
    When the person opens it in the review page
    Then the script has read nothing outside its own page and the review page is still there
    And a note it makes up about another page is saved, if at all, as a note about the component

  @acceptance @F.8
  Scenario: makes-one-component-from-a-sentence
    Given a project with a design system and no price card
    When the person says "make me a price card"
    Then they try one or more price cards on their own system, choose one, and find it in their project's components
