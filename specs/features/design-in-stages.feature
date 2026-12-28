Feature: Design in stages with the plugin's skills
  A developer designs with Claude in stages, each a skill in the Swash plugin that the start skill offers: the
  brief and design package, the brand kit, layouts, directions, figures, the built page, its revision, the
  documented components and flows, and adopting an existing project. The plugin check reads every skill, so a
  skill never sends Claude to a tool or a rule that does not exist and never types a threshold a rule holds. A
  skill run needs a Claude session, so the stages are checked on the committed design folder of one real run.
  From Prism's start-stages, build-on-system, document-ui-and-ux and feedback-and-revise features (e84c223).

  @integration @B.1
  Scenario: ships-the-start-skill-and-one-skill-per-stage
    Given the plugin's skills
    Then it holds design-start and the stage skills design-package, design-brand-kit, design-layouts, design-directions, design-figures, design-build, design-revise, design-document and design-adopt, each with a name equal to its folder and a description
    And the start skill links to each stage skill

  @integration @B.1
  Scenario: every-skill-names-only-real-tools
    Given the plugin's skills
    When the plugin check reads them
    Then every tool and rule id a skill names is in the registry, or on the coming list with the module card that brings it in

  @unit @B.1
  Scenario: refuses-a-skill-that-names-a-missing-tool
    Given a skill that names "the `palette` tool", which is neither in the registry nor on the coming list
    When the plugin check reads it
    Then it names the skill and the tool

  @unit @B.1
  Scenario: refuses-a-skill-that-types-a-threshold
    Given a skill that says "keep targets at 44px"
    When the plugin check runs
    Then it names the skill and asks for the rule that holds the value instead

  @integration @C.2
  Scenario: runs-each-stage-from-the-brief
    Given the committed design folder of one real run of the stages on a web app
    When it is checked
    Then it holds a brief, a brand kit, two or three greybox layouts and two or three directions, a built page and one revision with its feedback note
    And each HTML artifact passes the design check
