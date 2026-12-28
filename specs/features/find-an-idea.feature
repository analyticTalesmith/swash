Feature: A design is built on one idea of its own, and plain stays plain
  As a person asking for a design that is mine, I want it built on an idea that comes from my product and the people
  it is for, as quiet or as loud as my brief asks, and as a person who wants something plain, exactly that, done very
  well. As Claude designing for them, I need a way past the first idea that comes to me.
  The method is in plugin/skills/design-start/idea.md; chance deals the combinations of an idea's facets through the
  generate tool's combinations generator. The acceptance scenarios are judged by
  the owner reading samples.

  @acceptance @M.4
  Scenario: keeps-plain-plain
    Given "a simple monochrome design system, Material-like, nothing fancy"
    When Claude designs it
    Then it looks for no idea and adds no metaphor, mascot or illustration
    And the reasons say the design is plain because the person asked for it

  @acceptance @M.4
  Scenario: keeps-one-idea-when-loud
    Given a brief that asks for a mascot and illustrations everywhere
    When Claude designs the screens
    Then every illustration carries the same one idea
    And each screen still has one main thing

  @acceptance @M.4
  Scenario: puts-a-quiet-idea-in-how-it-works
    Given a corporate product whose sector calls for restraint
    When Claude designs it with an idea
    Then the idea is in what a person does or reads there, not in an added picture
    And it is not a sidebar, number cards, a chart and a table left at a library's defaults

  @acceptance @M.7
  Scenario: brings-the-idea-to-the-person
    Given a brief at product or brand stakes with no idea chosen
    When Claude has ideas that survive the strike
    Then it offers two or three, each in a sentence or two with what it gains and risks, and a recommendation
    And it waits for the person's choice

  @acceptance @M.9
  Scenario: says-how-loud-and-why
    Given a brief that doesn't say how far to go
    When Claude settles it from the audience and the sector
    Then it says in one line how much of an idea and how loud, with the reason, before any look is chosen

  @integration @M.7
  Scenario: deals-combinations-of-facets
    Given facets that each have one or more levels, a count and a seed
    When the combinations are dealt
    Then each combination holds one level of every facet
    And every level of a facet is dealt before any of its levels repeats
    And the same seed deals the same combinations

  @integration @M.7
  Scenario: refuses-a-facet-with-no-levels
    Given a facet with no levels
    When the combinations are dealt
    Then the error names the facet and says it needs at least one level
