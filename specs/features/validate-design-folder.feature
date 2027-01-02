Feature: Validate the design folder
  A developer keeps their design system in a design/ folder in their repo. Swash validates it and names the
  file and field of every problem, so people, agents and the other local tools can trust its files.
  From Prism's validate-design-folder.feature at e84c223; the command-line scenario moved to local-server.

  @integration @H.1
  Scenario: validates-a-design-folder
    Given a project whose design folder has a token that points at a missing token
    When the design folder is validated
    Then the problem is named with its file and the token's path

  @integration @H.1
  Scenario: accepts-a-valid-design-folder
    Given a project with a valid settings file, decision note, component entry and token file
    When the design folder is validated
    Then the validation succeeds
    And the coverage lists each design file as read with its format

  @integration @H.1
  Scenario: lists-design-files-not-validated-yet
    Given a project with a valid settings file, a brand voice file, a work file and a stray file in its design folder
    When the design folder is validated
    Then the coverage lists the brand voice file as skipped with the reason "no format for this design file yet"
    And the coverage lists the work file as skipped with the reason "work in flight is not validated"
    And the coverage lists the stray file as skipped with the reason "not a known design file"

  @integration @H.1
  Scenario: validating-nothing-says-so
    Given a project with no design files
    When its design folder is validated
    Then the answer says nothing was validated

  @integration @H.1
  Scenario: says-when-the-paths-match-no-design-file
    Given a project with a settings file and a source file outside its design folder
    When only the source file is validated
    Then the answer says no design file under the paths was validated

  Rule: Every problem names the file and the field

    @integration @H.1
    Scenario Outline: names-the-file-and-field-of-a-bad-entry
      Given a design folder where <problem>
      When the design folder is validated
      Then it fails with a problem in "<file>" at "<field>"

      Examples:
        | problem                                       | file                          | field                |
        | the settings file has an unknown key "colour" | design/swash.json             | colour               |
        | the org prefix is "Acme"                      | design/swash.json             | orgPrefix            |
        | the settings file is not JSON                 | design/swash.json             | (file)               |
        | a layer folder does not exist                 | design/swash.json             | layers.0             |
        | a layer is a file                             | design/swash.json             | layers.0             |
        | a decision note has the reason type "taste"   | design/decisions/pick-teal.md | reasonType           |
        | a considered option has no reason it lost     | design/decisions/pick-teal.md | considered.0.whyLost |
        | a decision note has no prose                  | design/decisions/pick-teal.md | (body)               |
        | a component entry's id is not its file name   | design/components/button.md   | id                   |
        | a component entry has no front matter         | design/components/button.md   | (file)               |
        | a token file is a list                        | design/tokens/color.json      | (file)               |
        | a decision note's file name is not an id      | design/decisions/Pick.md      | (file)               |
        | a work manifest names a canvas its medium lacks | design/work/hero/manifest.json | canvas            |
        | a page has no widths and no medium is named   | design/swash.json             | pages.0.widths       |
        | the reasons file names the source "taste"     | design/reasons.md             | defaults.0.source    |
        | a named default in the reasons file has no reason | design/reasons.md         | defaults.0.reason    |
        | the reasons file names a rule that is not a named default | design/reasons.md | defaults.0.rule  |

    @integration @H.1
    Scenario: requires-a-settings-file-in-a-design-folder
      Given a design folder with a decision note and no settings file
      When the design folder is validated
      Then it fails with a problem in "design/swash.json" at "(file)"

    @integration @H.1
    Scenario: needs-no-settings-file-for-one-file
      Given a design folder with a decision note and no settings file
      When only the decision note is validated
      Then the validation succeeds

    @integration @H.1
    Scenario: reads-the-rule-layer-whatever-paths-are-validated
      Given a design folder with a decision note and a rule layer file that loosens a floor
      When only the decision note is validated
      Then it fails with a problem in "design/rules/touch-target-minimum.yaml" at "params.minimumPx"

    @integration @H.1
    Scenario: reports-every-problem-at-once
      Given a design folder where the org prefix is "Acme" and a decision note has the reason type "taste" and no prose
      When the design folder is validated
      Then the error lists the three problems, sorted by file then field
      And no file outside the design folder is read

  Rule: Paths in design files stay inside the project

    @integration @H.1
    Scenario: refuses-a-layer-outside-the-project
      Given a project beside a folder "shared-design"
      And its settings file lists the layer "../shared-design"
      When the design folder is validated
      Then it fails with a problem in "design/swash.json" at "layers.0" saying it is outside the project
      And nothing outside the project is read

    @integration @H.1
    Scenario: refuses-a-layer-that-links-outside-the-project
      Given a project whose folder "packs/shared" links to a folder outside it
      And its settings file lists the layer "packs/shared"
      When the design folder is validated
      Then it fails with a problem in "design/swash.json" at "layers.0" saying it links outside the project

    @integration @H.1
    Scenario Outline: refuses-a-changed-file-outside-the-project
      Given a design folder whose decision note lists the file "<path>"
      When the design folder is validated
      Then it fails with a problem in "design/decisions/pick-teal.md" at "files.0" saying it is outside the project

      Examples:
        | path                  |
        | ../elsewhere/site.css |
        | /srv/site.css         |
        | C:/site.css           |
        | C:site.css            |
        | D:../site.css         |

    @integration @H.1
    Scenario: refuses-a-settings-file-that-links-outside-the-project
      Given a design folder whose settings file links outside the project
      When the design folder is validated
      Then it fails with a problem in "design/swash.json" at "(file)" saying it links outside the project

  Rule: The command line reports it through its exit code

    @system @H.1
    Scenario: exits-with-an-error-on-an-invalid-design-folder
      Given a project whose org prefix is "Acme"
      When "swash-local validate-design" runs in it
      Then it exits with code 1, the code of a tool that failed
      And standard error names "design/swash.json" and "orgPrefix"
