Feature: Check off-system values
  As anyone building on a design system with an agent, I want literal colours, spaces and type values in my code found,
  with the exact token to use when one fits, so that the code stays on the system. Serves Build on-system and Check.
  From Prism's check-off-system-values.feature at e84c223.

  Background:
    Given a project with the org prefix "acme" and colour, space, text, leading and font tokens

  @integration @G.2
  Scenario Outline: finds-a-literal-and-gives-the-exact-fix
    Given the file "<file>" holding <source>
    When the project is checked
    Then there is one finding for "<rule>" at the literal "<observed>" on its line and column
    And its fix replaces it with "<replacement>"

    Examples:
      | file           | source                                                      | rule               | observed            | replacement                    |
      | site.css       | .a { color: #0e8f8f; }                                      | off-system-colour  | #0e8f8f             | var(--acme-color-primary)      |
      | site.css       | :root { --brand: rgb(14, 143, 143); }                       | off-system-colour  | rgb(14, 143, 143)   | var(--acme-color-primary)      |
      | site.css       | .a { padding: 0 12px; }                                     | off-system-spacing | 12px                | var(--acme-space-3)            |
      | site.css       | .a { margin: -16px; }                                       | off-system-spacing | -16px               | calc(-1 * var(--acme-space-4)) |
      | site.css       | .a { font-size: 1rem; }                                     | off-system-type    | 1rem                | var(--acme-text-body)          |
      | site.css       | .a { line-height: 1.5; }                                    | off-system-type    | 1.5                 | var(--acme-leading-body)       |
      | site.css       | .a { font-weight: bold; }                                   | off-system-type    | bold                | var(--acme-font-weight-bold)   |
      | site.css       | .a { font-family: "Inter", sans-serif; }                    | off-system-type    | "Inter", sans-serif | var(--acme-font-body)          |
      | index.html     | <p style="color: #0e8f8f">Hi</p>                            | off-system-colour  | #0e8f8f             | var(--acme-color-primary)      |
      | index.html     | <style>.a { gap: 16px; }</style>                            | off-system-spacing | 16px                | var(--acme-space-4)            |
      | index.html     | <template><p style="color: #0e8f8f">Hi</p></template>      | off-system-colour  | #0e8f8f             | var(--acme-color-primary)      |
      | src/Card.tsx   | export const A = () => <p style={{ padding: 12 }} />;       | off-system-spacing | 12                  | "var(--acme-space-3)"          |
      | src/Card.tsx   | export const A = () => <p style={{ color: '#0e8f8f' }} />;  | off-system-colour  | #0e8f8f             | var(--acme-color-primary)      |
      | src/Card.jsx   | export const A = () => <p style={{ lineHeight: 1.5 }} />;   | off-system-type    | 1.5                 | "var(--acme-leading-body)"     |
      | site.css       | .a { background: /* #fff */ #0e8f8f; }                      | off-system-colour  | #0e8f8f             | var(--acme-color-primary)      |
      | site.css       | .a { padding: 12PX; }                                       | off-system-spacing | 12PX                | var(--acme-space-3)            |
      | site.css       | .a { color: #0E8F8F80; }                                    | off-system-colour  | #0E8F8F80           | var(--acme-color-overlay)      |
      | index.html     | <p style="content: &quot;a&quot;; padding: 12px">Hi</p>     | off-system-spacing | 12px                | var(--acme-space-3)            |
      | index.html     | <p style="background: url(a?x=1&copy=2); padding: 12px">Hi</p> | off-system-spacing | 12px         | var(--acme-space-3)            |
      | src/Card.tsx   | export const A = () => <p style={{ margin: '\u0030 12px' }} />; | off-system-spacing | 12px          | var(--acme-space-3)            |

  @integration @G.2
  Scenario: gives-no-fix-when-several-tokens-fit-and-names-them
    Given the file "site.css" holding .a { background: #fff; }
    When the project is checked
    Then the finding for "off-system-colour" has no fix and names "color.surface.card" and "color.surface.page"

  @integration @G.2
  Scenario: names-the-nearest-tokens-when-none-is-equal
    Given the file "site.css" holding .a { padding: 13px; color: #102030; }
    When the project is checked
    Then the finding for "off-system-spacing" has no fix and names "space.3" and "space.4" as nearest
    And the finding for "off-system-colour" names "color.ink.900" first as nearest

  @integration @G.2
  Scenario: leaves-values-that-are-not-literals-alone
    Given the file "site.css" holding .a { margin: 0; padding-top: 0px; color: currentColor; background: transparent; padding: var(--x); width: calc(100% - 12px); }
    When the project is checked
    Then there is no off-system finding

  @integration @G.2
  Scenario: treats-a-colour-with-another-alpha-as-another-colour
    Given the file "site.css" holding .a { color: rgb(14 143 143 / 0.4); }
    When the project is checked
    Then the finding for "off-system-colour" has no fix

  @integration @G.2
  Scenario: does-not-read-numbers-plain-words-or-quoted-text-as-colours
    Given the file "site.css" holding .a { width: 100%; z-index: 100; animation: fade 1s; font-family: "Red Hat Display", sans-serif; content: "black"; } .b { font-family: Red Hat Display, serif; font: 16px Tan Pro; }
    And the file "index.html" holding <p class="z-[100]">Hi</p>
    When the project is checked
    Then there is no "off-system-colour" finding

  @integration @G.2
  Scenario: reads-a-line-height-only-when-it-is-a-plain-number
    Given the file "site.css" holding .a { line-height: 150%; } .b { line-height: 1.5em; } .c { line-height: normal; }
    When the project is checked
    Then there is no off-system finding

  @integration @G.2
  Scenario: places-a-literal-after-line-breaks-in-an-html-attribute-at-its-own-column
    Given the file "index.html" holding a style attribute that spans three lines ending in CRLF, with "7px" on the last
    When the project is checked
    Then the finding for "off-system-spacing" is at the line and column of "7px"

  @integration @G.2
  Scenario: places-a-literal-at-its-own-column-in-a-file-that-starts-with-a-byte-order-mark
    Given the file "site.css" starting with a byte-order mark and holding "padding: 12px" on its second line
    When the project is checked
    Then the finding for "off-system-spacing" is at the line and column of "12px"

  @integration @G.2
  Scenario: counts-a-lone-carriage-return-as-a-line-break
    Given the file "site.css" whose two lines are split by a lone carriage return, with "12px" on the second
    When the project is checked
    Then the finding for "off-system-spacing" is on line 2 at the column of "12px"

  @integration @G.2
  Scenario: does-not-check-a-role-that-has-no-tokens
    Given a project with colour tokens only
    And the file "site.css" holding .a { padding: 13px; font-size: 1.125rem; }
    When the project is checked
    Then there is no off-system finding

  @integration @G.2
  Scenario: reads-the-role-s-groups-from-the-rule-s-params
    Given a project rule layer that sets the groups of "off-system-spacing" to "gap"
    And a "gap" token "gap.md" of 24px
    And the file "site.css" holding .a { padding: 24px; }
    When the project is checked
    Then there is one finding for "off-system-spacing" at the literal "24px" on its line and column
    And its fix replaces it with "var(--acme-gap-md)"

  @integration @G.2
  Scenario: gives-two-findings-for-a-px-text-size-and-the-off-system-fix-settles-both
    Given the file "site.css" holding .a { font-size: 14px; }
    When the project is checked
    Then there are findings for "text-size-relative" and "off-system-type"
    And the "off-system-type" fix replaces "14px" with "var(--acme-text-fine)"

  @integration @G.2
  Scenario: does-not-read-files-in-the-design-folder
    When the project is checked
    Then there is no off-system finding in "design/"

  Rule: Tailwind arbitrary values are reported without a fix

    @integration @G.2
    Scenario Outline: reports-an-arbitrary-value-in-a-class-name
      Given the file "<file>" holding <source>
      When the project is checked
      Then there is a finding for "<rule>" at "<observed>" with no fix naming "<token>"
      And there is no finding at "w-[13px]"

      Examples:
        | file         | source                                                                       | rule               | observed            | token         |
        | index.html   | <p class="hover:bg-[#0e8f8f] w-[13px]">Hi</p>                                | off-system-colour  | hover:bg-[#0e8f8f]  | color.primary |
        | src/Card.tsx | export const A = () => <p className="p-[13px] w-[13px]" />;                   | off-system-spacing | p-[13px]            | space.3       |
        | src/Card.tsx | export const A = () => <p className="text-[14px] w-[13px]" />;                | off-system-type    | text-[14px]         | text.fine     |
        | index.html   | <p class="!p-[12px] w-[13px]">Hi</p>                                         | off-system-spacing | !p-[12px]           | space.3       |
        | index.html   | <p class="p-[12px]! w-[13px]">Hi</p>                                         | off-system-spacing | p-[12px]!           | space.3       |

  Rule: Coverage says what was read

    @integration @G.2
    Scenario: lists-html-and-jsx-files-as-read
      Given the files "index.html" and "src/Card.tsx" with no literals
      When the project is checked
      Then the coverage lists "index.html" as read with the format "html" and "src/Card.tsx" with the format "jsx"

    @integration @G.2
    Scenario: skips-a-jsx-file-that-does-not-parse
      Given the file "src/Broken.tsx" holding export const A = () => <p style={{ color: '#fff' }
      When the project is checked
      Then the coverage lists "src/Broken.tsx" as skipped with a reason starting "could not parse:"

  Rule: A suggestion names a token whose role fits the property

    @unit @G.2
    Scenario: suggests-a-token-whose-role-fits-the-property
      Given a system with ink, surface, primary and danger tokens
      And a stylesheet that sets a text color equal to the ink value
      When the code is checked
      Then the finding suggests the ink token, and no surface or danger token

    @unit @G.2
    Scenario: suggests-from-the-theme-the-rule-sits-in
      Given a system whose dark theme has a primary and a danger-text close in value
      And a rule under the dark theme that uses the primary value
      When the code is checked
      Then the finding suggests the dark theme's primary

    @unit @G.2
    Scenario: says-when-only-a-token-with-another-role-is-near
      Given a background value that is close only to a danger token
      When the code is checked
      Then the finding says no background token matches, names the close token with its role, and does not tell the developer to use it

    @unit @G.2
    Scenario: suggests-for-a-color-variable-a-token-of-the-job-its-name-states
      Given a system whose dark theme has a primary and a danger-text close in value, and surface and ink tokens
      And a stylesheet declaring --color-brand-500 under the dark theme, --surface and --ink, none equal to a token
      When the code is checked
      Then --color-brand-500 gets the dark primary, --surface a surface token and --ink an ink token
      And no status token is offered to any of them
