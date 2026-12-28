Feature: Context with decisions
  As anyone building with an agent on a project's design system, I want to ask for a component by id or by the
  job I am doing, so that I get its states, its tokens and the decisions behind it, and see what the entry is
  missing. From Prism's context-with-decisions.feature at e84c223. The rule "Component entries are validated in
  full" is check-design-folder.feature's (checks-module). A small project stands in for Prism's sample project,
  and the command line and server scenarios run the built local server, whose command line takes the tool's
  input as JSON.

  Background:
    Given a project with the org prefix "acme", the components "button", "link" and "dialog", colour and radius tokens, and decision notes

  @integration @E.1
  Scenario: answers-by-id-with-the-component-its-states-tokens-and-decisions
    When context is asked for the id "button"
    Then the answer holds one component, "button", with its code file, export, variants and states
    And its "Use it for" and "Do not use it for" texts
    And its tokens "color.action.primary", "color.action.hover" and "radius.control", in that order, with "--acme-color-action-primary" valued "var(--acme-color-teal-600)"
    And its contract "button" with the file "design/contracts/button.md"
    And no gaps and no tokens outside the component

  @integration @H.1
  Scenario Outline: applies-a-decision-note-through-the-files-it-names
    Given a decision note "<note>" whose files are "<files>"
    When context is asked for the id "button"
    Then the note "<note>" <applies>

    Examples:
      | note           | files                          | applies        |
      | button-entry   | design/components/button.md    | applies        |
      | button-code    | ./src/components/ui/button.tsx | applies        |
      | teal-primary   | design/tokens/color.json       | applies        |
      | link-underline | src/components/ui/link.tsx     | does not apply |

  @integration @H.1
  Scenario: lists-the-notes-that-apply-newest-first
    Given decision notes dated "2026-10-01" and "2026-11-01" that both name the button's code file
    When context is asked for the id "button"
    Then the note dated "2026-11-01" comes first

  @integration @H.3
  Scenario Outline: reports-what-a-component-entry-is-missing
    Given the button entry <change>
    When context is asked for the id "button"
    Then the component has a gap at "<field>" saying "<message>"

    Examples:
      | change                                                  | field       | message                                          |
      | has no "Use it for" section                             | (body)      | has no "Use it for" section                      |
      | has an empty "Do not use it for" section                | (body)      | has no "Do not use it for" section               |
      | has no code path                                        | code        | is not given; say which file holds the component |
      | lists no states                                         | states      | is not given; list the component's states        |
      | names the token pattern "color.brand.*"                 | tokens.2    | "color.brand.*" matches no token                 |
      | names the contract "toggle"                             | contracts.1 | "toggle" has no file design/contracts/toggle.md  |
      | has "Do not use it for" only inside a fenced code block | (body)      | has no "Do not use it for" section               |

  @integration @E.1
  Scenario: fails-on-an-id-that-is-not-a-component
    When context is asked for the id "card"
    Then it fails saying 'No component "card". Components: button, dialog, link.'

  @integration @E.1
  Scenario: fails-without-an-id-or-a-job-and-with-both
    When context is asked with neither an id nor a job, and then with both
    Then it fails saying "Give an id or a job." and then "Give an id or a job, not both."

  @integration @E.1
  Scenario: fails-on-an-empty-job
    When context is asked for the job ""
    Then its input is refused, saying "job: Give a job in words."

  @integration @H.1
  Scenario: fails-like-check-on-an-invalid-design-folder
    Given the button entry lists its variants as text instead of a list
    When context is asked for the id "button"
    Then it fails with a problem in "design/components/button.md" at "variants"

  Rule: A job finds components and tokens by their words

    @integration @E.1
    Scenario: finds-the-page-background-token-by-its-role
      Given a token "color.background" described as the page background
      When context is asked for the job "page background"
      Then the matching tokens include "color.background"

    @integration @E.1
    Scenario: ranks-components-by-the-words-of-their-use-and-their-aliases
      When context is asked for the job "confirm deleting a project"
      Then the first component is "dialog" with the matched words "confirm" and "deleting"

    @integration @E.1
    Scenario: counts-words-in-do-not-use-it-for-against-a-component
      When context is asked for the job "move the user forward to another page"
      Then the first component is "link"
      And "button" follows with "another" and "page" counted against it

    @integration @E.1
    Scenario: puts-a-component-whose-alias-is-the-whole-job-first
      When context is asked for the job " Confirm  action"
      Then the first component is "dialog", ahead of "button" with the same words matched

    @integration @E.1
    Scenario: finds-tokens-by-their-path-and-description
      When context is asked for the job "muted text on a card"
      Then the first token is "color.text.muted" with its CSS variable "--acme-color-text-muted" and its description

    @integration @E.1
    Scenario: returns-nothing-for-a-job-no-word-matches
      When context is asked for the job "video subtitles"
      Then the answer has no components and no tokens

    @integration @E.1
    Scenario: returns-at-most-the-limit
      When context is asked for the job "action" with the limit 1
      Then the answer has one component, "button", and one token, "color.action.hover", the first of each tie by id and path

  Rule: The same answer from the command line and the server

    @system @E.1
    Scenario: answers-from-the-command-line
      Given the button entry has no code path and a decision note "primary-is-teal" names the colour tokens
      When "swash-local context --input {\"id\":\"button\"}" runs in the project
      Then it exits with 0 and prints the button component with its decision "primary-is-teal" and its gap at "code"

    @system @E.1
    Scenario: refuses-a-limit-that-is-not-a-whole-number
      When "swash-local context --input {\"job\":\"action\",\"limit\":0.5}" runs in the project
      Then it exits with 2 saying "limit: Limit must be a whole number from 1 to 20."

    @system @E.1
    Scenario: answers-through-the-servers-context-tool
      Given the built local server started in the project
      When a client calls "context" with the job "primary action"
      Then the result's first component is "button"
