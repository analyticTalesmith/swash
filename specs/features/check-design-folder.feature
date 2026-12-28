Feature: Check refuses a design folder with problems
  The check validates the design folder before it judges any code, and names the file and field of every
  problem, so nothing is checked against a broken system.
  From Prism's project-tokens.feature and context-with-decisions.feature at e84c223: the validation scenarios
  that run through the check. "Lists a component entry in coverage as read" is proved by
  validate-design-folder.feature's accepts-a-valid-design-folder, so it is not repeated here.

  Rule: Every token problem names the file and the field

    @integration @H.1
    Scenario Outline: names-the-file-and-field-of-a-bad-token
      Given a token file where <problem>
      When the project is checked
      Then it fails with a problem in "<file>" at "<field>"

      Examples:
        | problem                                         | file                     | field                      |
        | a colour is a string                            | design/tokens/color.json | color.primary.$value       |
        | a dimension is in em                            | design/tokens/space.json | space.gap.$value.unit      |
        | an alias points at a missing token              | design/tokens/color.json | color.primary.$value       |
        | an alias points at a dimension from a colour    | design/tokens/color.json | color.primary.$value       |
        | two aliases point at each other                 | design/tokens/color.json | color.a.$value             |
        | a name has a space                              | design/tokens/color.json | color.primary blue         |
        | a token has no type                             | design/tokens/size.json  | size.gap                   |
        | a path is defined in two files                  | design/tokens/color.json | color.primary              |
        | a token uses $ref                               | design/tokens/color.json | color.primary.$ref         |
        | a token has an unknown key "$mode"              | design/tokens/color.json | color.primary.$mode        |
        | a token file is named "index"                   | design/tokens/index.json | (file)                     |
        | a token file is named "Index"                   | design/tokens/Index.json | (file)                     |
        | a token sits at the top of a file               | design/tokens/color.json | (file)                     |
        | two paths give the same CSS name                | design/tokens/color.json | color.a.b                  |
        | an alias points at a group                      | design/tokens/color.json | color.primary.$value       |
        | a token holds a child token                     | design/tokens/color.json | color.blue.light           |
        | a font list is empty                            | design/tokens/font.json  | font.body.$value           |

    @integration @H.1
    Scenario: refuses-the-tailwind-map-without-a-prefix
      Given a project whose settings turn on the map "tailwind" with no prefix
      When the project is checked
      Then it fails with a problem in "design/swash.json" at "maps.0"

  Rule: Component entries are validated in full

    @integration @H.1
    Scenario Outline: names-the-file-and-field-of-a-bad-component-entry
      Given a component entry where <problem>
      When the project is checked
      Then it fails with a problem in "design/components/button.md" at "<field>"

      Examples:
        | problem                                    | field      |
        | the variants are text, not a list          | variants   |
        | there is an unknown field "colour"         | colour     |
        | a token pattern has a space                | tokens.0   |
        | the code path leaves the project           | code       |
        | a state is not an id                       | states.0   |
