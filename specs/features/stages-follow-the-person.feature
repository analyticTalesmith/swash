Feature: The stages follow the person
  After the brief, the design stages follow how the person wants to choose: a look described in words before any
  layout, strengths of an aesthetic already chosen, the second theme of a direction. Every option is labeled so it
  can be told apart, and shown side by side even before a design system exists. The tools answer with what matters:
  validate-design lists the problems and a count of rules run, and the full rule list only when asked. From the
  first installed run's friction report. The acceptance scenarios are the owner's
  read of one run by Claude with only the plugin, from a brief with no look.

  @acceptance @M.7
  Scenario: describes-aesthetics-in-words-before-any-layout
    Given a brief with no look and a person who wants to choose the aesthetic first
    When Claude offers the looks
    Then it describes three to five fitting aesthetics in words with a recommendation, draws nothing, and records the choice

  @acceptance @D.3
  Scenario: labels-every-option-so-it-can-be-told-apart
    Given three layout options in design/work
    When Claude shows them
    Then each page carries its option's name as a large label, and they are shown side by side with the same labels

  @acceptance @D.3
  Scenario: offers-strengths-of-a-chosen-aesthetic
    Given a brief whose aesthetic is already chosen
    When the directions stage runs
    Then it offers restrained, full and with-a-secondary-aesthetic versions of that aesthetic, and records the strength

  @integration @A.3
  Scenario: shows-options-side-by-side-before-a-system-exists
    Given layout artifacts in design/work and no design system yet
    When the board runs
    Then it shows the options side by side with their labels

  @unit @A.3
  Scenario: returns-only-problems-and-a-count-when-the-design-folder-is-clean
    Given a design folder with no problems
    When validate-design runs without asking for the rule list
    Then it returns a clean result and the count of rules run, without listing each rule

  @unit @A.3
  Scenario: lists-every-rule-when-asked
    Given a design folder
    When validate-design runs and asks for the rule list
    Then it returns every rule run with its result

  @unit @A.3
  Scenario: reports-a-reasons-file-without-its-front-matter
    Given a design/reasons.md written as prose with no front matter
    When validate-design runs
    Then it reports the missing id and defaults with the template to use
