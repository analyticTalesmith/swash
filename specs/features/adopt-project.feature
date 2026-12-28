Feature: Adopt an existing project
  As a developer with an existing app, Claude reads my theme and components into a proposal I can inspect before
  accepting it. From Prism's adopt-project.feature at e84c223. Its two scenarios about component entries in the
  check are check-component-entries.feature's (checks-module).

  @integration @B.4
  Scenario: scans-a-theme-and-discovers-components
    Given a project with CSS variables, token JSON and two exported components, one documented
    When sync creates a proposal
    Then observed tokens and the undocumented component are written to the proposal
    And unsupported values are reported as skipped
    And the documented component is skipped

  @integration @B.4
  Scenario: adopts-a-project-with-no-design-folder
    Given a project with CSS variables and no design folder
    When sync creates the proposal "adopt" and it is applied with a decision note
    Then "design/swash.json" holds "{}"
    And "design/tokens/color.json" holds the observed colour

  @integration @B.4
  Scenario: preserves-a-proposal-already-being-edited
    Given a proposal folder already exists
    When sync is asked to use its id
    Then sync reports that the folder exists and writes nothing

  @integration @B.4
  Scenario Outline: discovers-each-named-export-form
    Given a component source containing <source>
    When sync scans the source
    Then it proposes the export "Card"

    Examples:
      | source                                        |
      | export function Card() {}                     |
      | export const Card = () => null;               |
      | function Card() {} export { Card };           |
      | function Other() {} export { Other as Card }; |
      | export default function Card() {}             |

  @integration @B.4
  Scenario: skips-an-unsupported-length-unit
    Given a theme with an em length
    When sync scans that theme
    Then it skips the length naming its unit

  @integration @B.4
  Scenario: gives-an-alias-its-observed-target-type
    Given a theme with a colour and an alias to it
    When sync scans that theme
    Then the alias has the colour type

  @integration @B.4
  Scenario: keeps-a-token-files-descriptions-and-extensions
    Given a token file with a group description and a token with a description and extensions
    When sync copies it into a proposal
    Then the copy keeps both descriptions and the extensions, and names the line of the value

  @integration @B.4
  Scenario: skips-a-token-whose-path-extends-another
    Given a theme declaring "--color-blue" and then "--color-blue-500"
    When sync scans that theme
    Then it keeps "color.blue" and skips the other, naming both paths

  @integration @B.4
  Scenario: observes-a-font-weight
    Given a theme declaring "--font-weight-body: 400"
    When sync scans that theme
    Then it is observed as a font weight

  @integration @B.4
  Scenario: brings-in-a-standard-shadcn-palette
    Given a project with shadcn's standard globals.css, light and dark, including alpha colors and --radius
    When it is synced into the design folder
    Then every variable comes in as a token with its value, and none is skipped
    And projecting it gives every shadcn variable and Tailwind utility back with that value

  @integration @B.4
  Scenario: brings-in-one-word-variables-by-their-value
    Given a stylesheet with --brand: #e8590c, --ink, --surface and --radius: 6px
    When it is synced into the design folder
    Then each comes in as a token in the group its value belongs to (colour, dimension), and none is skipped

  @integration @B.4
  Scenario: reads-shadcn-hsl-triplets-as-colors
    Given an older shadcn globals.css whose colors are written as --primary: 24 95% 50%
    When it is synced into the design folder
    Then each triplet comes in as the color it stands for

  @integration @B.4
  Scenario: says-which-variables-it-could-not-read-and-why
    Given a stylesheet with a variable whose value is not a color, length or number
    When it is synced
    Then the result lists it with the real reason, and the rest come in
