Feature: Apply a proposal
  As a person who has accepted a proposal, I want it moved into the living design/ folder with a note saying
  why, checked whole before anything is written and undone if a write fails, so that the accepted system is the
  truth and a later session can answer "why did we choose this". A process stopped partway can leave some files
  written. Serves Evolve and Start a system.
  From Prism's apply-proposal.feature at e84c223. Swash's project tool writes the token projection only, so the
  background projects the tokens where Prism's projected the board.

  Background:
    Given a project with a colour token file and its projected tokens
    And a proposal "colour-0" holding "tokens/color.json" with a new primary colour, "tokens/themes/dark/color.json" with its dark value, and "index.html" at its top level

  @integration @H.1
  Scenario: applies-the-proposal-with-a-decision-note
    When "colour-0" is applied with the note "teal-primary" on the clock's date 2026-12-03
    Then "design/tokens/color.json" holds the proposal's tokens and "design/tokens/themes/dark/color.json" its dark value
    And "design/decisions/teal-primary.md" is a valid decision note dated 2026-12-03 whose files are "design/tokens/color.json" and "design/tokens/themes/dark/color.json"
    And the answer lists "design/work/colour-0/index.html" as left
    And the proposal folder is unchanged
    And the project then checks with no "generated-files-current" finding

  @integration @H.2
  Scenario: an-entry-and-its-sample-are-applied-together
    Given a proposal with a component's entry and its sample
    When it is applied
    Then both are in design/ and the decision note names both

  @integration @H.2
  Scenario Outline: refuses-and-writes-nothing
    Given <situation>
    When "<proposal>" is applied with the note "teal-primary"
    Then it fails with "<message>"
    And nothing under design/ outside work/ has changed

    Examples:
      | situation                                                     | proposal | message                                                                                                                     |
      | nothing more                                                  | missing  | design/work/missing/ does not exist                                                                                         |
      | a proposal "notes" holding only "readme.md"                   | notes    | proposal notes has nothing to apply: put files under tokens/, components/, contracts/, flows/, playbooks/, rules/ or brand/ |
      | the proposal's colour file already in design/tokens/          | colour-0 | proposal colour-0 changes nothing in design/                                                                                |
      | a decision note "teal-primary" already                        | colour-0 | design/decisions/teal-primary.md already exists; choose another note id                                                     |
      | a proposal "bad" holding "tokens/color.json" that is not JSON | bad      | design/tokens/color.json                                                                                                    |
      | a proposal "deep" holding "tokens/old/color.json"             | deep     | tokens/old/color.json would not be a known design file                                                                      |
      | a proposal "css" holding "components/button.css"              | css      | components/button.css would not be a known design file                                                                      |
      | a proposal "cased" holding "components/Button.html"           | cased    | components/Button.html would not be a known design file                                                                     |
      | a hand-written "design/css/index.css"                         | colour-0 | design/css/index.css is not a generated file                                                                                |
      | a proposal "rules-0" whose rule layer loosens a floor         | rules-0  | loosens the floor                                                                                                           |

  @integration @H.2
  Scenario: names-a-wrong-note-field
    When "colour-0" is applied with a note whose reasonType is "hunch"
    Then it fails naming "note.reasonType"
    And nothing under design/ outside work/ has changed

  @integration @H.2
  Scenario: writes-generator-output-as-a-proposal-apply-takes
    When the colour generator runs with write for that project
    Then "design/work/colour-0/tokens/color.json" and "design/work/colour-0/tokens/themes/dark/color.json" are written
    And applying "colour-0" writes "design/tokens/color.json" and "design/tokens/themes/dark/color.json"

  @system @H.2
  Scenario: applies-from-the-command-line
    When "swash-local apply --input <json>" runs in the project with the proposal "colour-0" and a note
    Then it exits with 0 and prints "design/tokens/color.json", "design/decisions/teal-primary.md" and "design/css/color.css"

  @system @H.2
  Scenario: applies-through-the-servers-apply-tool
    Given the built local server started in the project
    When a client calls "apply" with the proposal "colour-0" and a note
    Then the result's written list is "design/tokens/color.json" and "design/tokens/themes/dark/color.json"
