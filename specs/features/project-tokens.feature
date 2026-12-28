Feature: Project tokens to CSS
  As anyone keeping a design system with an agent, I want my token files turned into CSS, and into the
  framework maps my stack uses, so that code reads every value from one home. Serves Build on-system.
  From Prism's project-tokens.feature at e84c223. The project tool writes only the token projection (the CSS
  variables, the resolver and the Tailwind and shadcn maps); the token and component maps and DESIGN.md are
  token-and-component-maps.feature's and design-md.feature's; the board and its pages are the surfaces module's.
  The rules "A stale generated file fails the check" and "Every token problem names the file and the field"
  (but for writing nothing on an invalid folder) are check-generated-files.feature's and
  check-design-folder.feature's (checks-module). A small project stands in for Prism's sample project.

  @integration @E.4
  Scenario: writes-tokens-for-tailwind-and-shadcn
    Given a design folder with colour tokens and a project that uses Tailwind and shadcn
    When the project tokens are written
    Then the CSS variables, the Tailwind theme and the shadcn map all point at those tokens

  @integration @E.4
  Scenario: writes-one-css-file-per-token-group-and-an-index
    Given a project with a colour token file holding "blue.500" and "primary" as an alias of it, and a space token file
    When the tokens are projected
    Then "design/css/color.css" holds the header, "--color-blue-500: oklch(0.62 0.19 255);" and "--color-primary: var(--color-blue-500);" inside the tokens layer
    And "design/css/index.css" imports "color.css" and "space.css" in that order after declaring the tokens layer
    And no framework map is written

  @integration @E.4
  Scenario: applies-the-org-and-project-prefixes
    Given a project with the org prefix "acme", the project prefix "shop" and a colour token file
    When the tokens are projected
    Then "design/css/color.css" holds "--acme-shop-color-primary: var(--acme-shop-color-blue-500);"

  @unit @E.4
  Scenario Outline: writes-each-token-type-as-css
    Given a token of type <type> with the value <value>
    When it is projected
    Then its CSS value is "<css>"

    Examples:
      | type        | value                                                                                                                                                                                                                                                   | css                                      |
      | color       | { "colorSpace": "oklch", "components": [0.62, 0.19, 255], "alpha": 0.5 }                                                                                                                                                                                | oklch(0.62 0.19 255 / 0.5)               |
      | color       | { "colorSpace": "srgb", "components": [1, 0, 0] }                                                                                                                                                                                                       | #ff0000                                  |
      | color       | { "colorSpace": "srgb", "components": [0.0549, 0.5608, 0.5608] }                                                                                                                                                                                        | #0e8f8f                                  |
      | color       | { "colorSpace": "srgb", "components": [0.0549, 0.5608, 0.5608], "alpha": 0.5 }                                                                                                                                                                          | color(srgb 0.0549 0.5608 0.5608 / 0.5)   |
      | color       | { "colorSpace": "srgb", "components": [0.055, 0.5, 0.5] }                                                                                                                                                                                               | color(srgb 0.055 0.5 0.5)                |
      | color       | { "colorSpace": "srgb", "components": [1.1, 0, -0.2] }                                                                                                                                                                                                  | color(srgb 1.1 0 -0.2)                   |
      | color       | { "colorSpace": "display-p3", "components": [1, 0, 0] }                                                                                                                                                                                                 | color(display-p3 1 0 0)                  |
      | color       | { "colorSpace": "oklch", "components": [0.5, 0.1, 200], "alpha": 1 }                                                                                                                                                                                    | oklch(0.5 0.1 200)                       |
      | color       | { "colorSpace": "hsl", "components": ["none", 0, 50] }                                                                                                                                                                                                  | hsl(none 0 50)                           |
      | dimension   | { "value": 1.5, "unit": "rem" }                                                                                                                                                                                                                         | 1.5rem                                   |
      | duration    | { "value": 200, "unit": "ms" }                                                                                                                                                                                                                          | 200ms                                    |
      | fontFamily  | ["Inter Tight", "system-ui", "sans-serif"]                                                                                                                                                                                                              | "Inter Tight", system-ui, sans-serif     |
      | fontWeight  | "semi-bold"                                                                                                                                                                                                                                             | 600                                      |
      | cubicBezier | [0.2, 0, 0, 1]                                                                                                                                                                                                                                          | cubic-bezier(0.2, 0, 0, 1)               |
      | number      | 1.5                                                                                                                                                                                                                                                     | 1.5                                      |
      | shadow      | { "color": { "colorSpace": "oklch", "components": [0, 0, 0], "alpha": 0.2 }, "offsetX": { "value": 0, "unit": "px" }, "offsetY": { "value": 1, "unit": "px" }, "blur": { "value": 2, "unit": "px" }, "spread": { "value": 0, "unit": "px" }, "inset": true } | inset 0px 1px 2px 0px oklch(0 0 0 / 0.2) |

  @integration @E.4
  Scenario: lists-tokens-of-a-type-it-does-not-project-yet
    Given a project with a border token "border.focus" in a token file
    When the tokens are projected
    Then the CSS file's header lists "border.focus" as not projected yet
    And the file holds no variable for it

  @integration @E.4
  Scenario: writes-the-framework-maps-the-project-turns-on
    Given a project with the org prefix "acme", maps "tailwind" and "shadcn", and tokens "color.primary", "radius.base", "spacing.4" and "motion.fast"
    When the tokens are projected
    Then "design/css/tailwind.css" holds "--color-primary: var(--acme-color-primary);" and "--spacing-4: var(--acme-spacing-4);" inside "@theme"
    And its header names the group "motion" as not mapped
    And "design/css/shadcn.css" holds "--primary: var(--acme-color-primary);" and "--radius: var(--acme-radius-base);" inside ":root"
    And its header lists "--background" among the names with no token

  @integration @E.4
  Scenario: rewrites-only-what-changed-and-removes-what-is-no-longer-produced
    Given a projected project with the org prefix "acme", the map "shadcn" and a hand-written "design/css/extra.css"
    When the map is switched off and the tokens are projected again
    Then "design/css/shadcn.css" is removed
    And the colour file is listed as unchanged
    And "design/css/extra.css" is left as it was

  @integration @E.4
  Scenario: refuses-to-overwrite-a-hand-written-file-at-a-generated-path
    Given a project with a colour token file and a hand-written "design/css/color.css"
    When the tokens are projected
    Then it fails naming "design/css/color.css" as not a generated file
    And the hand-written file is unchanged and no other file is written

  @integration @E.4
  Scenario: refuses-to-write-through-a-link-that-leads-out-of-the-generated-folder
    Given a project whose "design/css" is a link to its "src" folder holding "color.css"
    When the tokens are projected
    Then it fails without writing
    And "src/color.css" is unchanged

  @integration @E.4
  Scenario: writes-nothing-for-an-invalid-design-folder
    Given a project whose colour token is a string
    When the tokens are projected
    Then it fails with a problem in "design/tokens/color.json" at "color.primary.$value"
    And no file is written in "design/css"

  @system @E.4
  Scenario: projects-from-the-command-line
    Given a project with a colour token file
    When "swash-local project" runs in it
    Then it exits with 0 and names each file it wrote
    And "design/css/index.css" exists

  @system @E.4
  Scenario: projects-through-the-servers-project-tool
    Given the built local server started in a project with a colour token file
    When a client calls "project"
    Then the result lists the token CSS and the resolver as written

  @unit @E.4
  Scenario: keeps-a-hex-a-hex
    Given a token whose value is #0e8f8f
    When it is projected to CSS
    Then the CSS says #0e8f8f

  @unit @E.4
  Scenario: names-type-sizes-the-way-tailwind-does
    Given a kit with a type scale
    When the Tailwind map is projected
    Then sizes are --text-<step> with --text-<step>--line-height, as type-scale writes them
    And the token map names the same variables

  @integration @E.4
  Scenario: says-that-tailwinds-default-colors-are-removed
    Given a project with the Tailwind map on, for Tailwind v4 or v3
    When the tokens are projected
    Then the result says Tailwind's default colors are removed and to use the project's own
    And applying a proposal says it too
    And it says nothing about them when the map is off
