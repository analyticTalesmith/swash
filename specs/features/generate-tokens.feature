Feature: Generate tokens
  As anyone starting or extending a design system with an agent, I want colour and spacing tokens generated from
  a few choices, repeatable from a seed and meeting the floors by construction, so that the system starts
  professional and stays within the rules. Serves Start a system.
  From Prism's generate-tokens.feature at e84c223. The generate tool runs colour, spacing and directions (see
  draw-directions.feature); a type scale is the engine's type-scale tool, tested with the engine, and one
  colour pair is the engine's contrast tool (ADR 0015), so Prism's contrast scenarios name that tool and a
  floor as its wcag target (a floor of 7 is "wcag-7"). The tool takes the generator's input under "input", as
  Prism's did.

  @unit @D.1
  Scenario: makes-light-and-dark-palettes-with-every-role
    When the colour generator runs with the brand "#0e8f8f" and the scheme "complementary"
    Then it returns "color.json" (light, the main theme by default) and "themes/dark/color.json", each with the roles ground, surface, surface-raised, ink, ink-muted, border, border-control, primary, on-primary, primary-text, accent, on-accent, success, on-success, success-text, warning, on-warning, warning-text, danger, on-danger, danger-text, info, on-info and info-text

  @unit @D.1
  Scenario: keeps-the-brand-colour-exactly-as-the-light-primary
    When the colour generator runs with the brand "#f2c21b" and the scheme "monochrome"
    Then the light "primary" is the brand colour "#f2c21b"
    And the light "primary-text" is darker than the brand colour, because the brand colour is too light to read on the ground

  @unit @D.1
  Scenario: meets-the-contrast-floor-by-construction-for-any-brand-colour-and-scheme
    When the colour generator runs for 60 brand colours across the hue circle, every scheme and two seeds
    Then every pair in every contrast report meets the effective normal text ratio
    And every colour sits inside sRGB after rounding
    And the dark primary and both accents meet the non-text ratio against their ground

  @unit @D.1
  Scenario: keeps-the-brand-exactly-at-the-edge-of-the-gamut-and-says-when-it-cannot-stand-out
    When the colour generator runs with each of the brands "#00ff00", "#006666", "#0088ff", "#0000ff", "#ff00ff" and "#ffffff"
    Then each light "primary" gives back its brand's exact hex
    And for "#ffffff" the notes say the primary cannot stand out on the light ground

  @unit @D.1
  Scenario: reaches-the-schemes-hues-on-both-sides-of-the-brand
    When the colour generator runs with the brand "#d9261c", the scheme "triadic" and the seeds 0 to 9
    Then some accents sit about 120 degrees one way round the hue circle and some about 120 degrees the other way

  @unit @D.1
  Scenario: darkens-the-light-levels-for-dark-with-accent-without-changing-their-order
    When the colour generator runs with the brand "#0e8f8f" and the schemes "monochrome" and "dark-with-accent"
    Then the dark-with-accent light ground, surface and surface-raised keep the monochrome order
    And its light ground is darker than the monochrome one

  @integration @D.1
  Scenario: builds-to-a-stricter-floor-when-the-project-raises-it
    Given a project whose rule layer raises "text-contrast-minimum" normalRatio to 7
    When the colour generator runs for that project with the brand "#0e8f8f" and the scheme "analogous"
    Then every pair in the contrast report meets 7
    And the notes say the primary moved, because no text colour reaches 7 on the brand colour

  @unit @D.1
  Scenario: gives-the-same-bytes-for-the-same-input-and-seed
    When the colour generator runs twice with the brand "#5b8def", the scheme "triadic" and the seed 3
    Then both answers are byte-identical
    And a run with the seeds 0 to 9 gives more than one accent

  @unit @D.1
  Scenario Outline: places-the-accent-by-the-scheme
    When the colour generator runs with the brand "#d9261c" and the scheme "<scheme>"
    Then the light accent's hue is <relation> the brand hue

    Examples:
      | scheme        | relation                |
      | monochrome    | within 10 degrees of    |
      | analogous     | 15 to 60 degrees from   |
      | complementary | 160 to 200 degrees from |

  @unit @D.4
  Scenario: designs-the-dark-palette-per-surface
    When the colour generator runs with the brand "#0e8f8f" and the scheme "complementary"
    Then the dark ground is near black and tinted toward the brand hue
    And the dark ground, surface and surface-raised rise in lightness in that order
    And the dark ink is lighter than the ground but not pure white

  @unit @D.1
  Scenario: keeps-neutrals-grey-for-a-grey-brand-and-status-colours-recognisable
    When the colour generator runs with the brand "#808080" and the scheme "complementary"
    Then the light and dark grounds have no chroma
    And in both palettes the status colours keep their chroma and stop well short of white and black

  @unit @D.1
  Scenario: changes-a-foregrounds-lightness-just-enough-to-meet-the-floor
    When the contrast tool fixes the foreground "#7a9fd6" on the background "#ffffff"
    Then the new foreground keeps the hue and meets 4.5 on the background
    And making it any lighter by a step would fall below 4.5

  @unit @D.1
  Scenario: leaves-a-foreground-that-already-meets-the-floor-unchanged
    When the contrast tool fixes the foreground "#1f4fa8" on the background "#ffffff"
    Then the foreground is unchanged

  @unit @D.1
  Scenario: refuses-a-floor-no-lightness-can-meet
    When the contrast tool fixes the foreground "#888888" on the background "#777777" to the target "wcag-7"
    Then it says no foreground can reach 7 on "#777777"

  @unit @D.2
  Scenario Outline: builds-a-spacing-scale
    When the spacing generator runs with the unit <unit>, the shape "<shape>" and <steps> steps
    Then the space tokens are <values>

    Examples:
      | unit | shape     | steps | values                               |
      | 4    | linear    | 4     | 0.25rem, 0.5rem, 0.75rem, 1rem       |
      | 8    | geometric | 5     | 0.5rem, 1rem, 1.5rem, 2rem, 3rem     |

  @integration @D.1
  Scenario Outline: refuses-an-input-outside-its-lists-and-ranges-naming-the-field
    When the "<generator>" generator runs with <input>
    Then it fails naming the field "<field>"

    Examples:
      | generator | input                           | field     |
      | colour    | the brand "teal"                | brand     |
      | colour    | the scheme "rainbow"            | scheme    |
      | spacing   | the unit 5                      | unit      |
      | generate  | an unknown generator "gradient" | generator |

  @unit @D.1
  Scenario: gives-controls-an-edge-that-meets-three-to-one
    Given a brief and a brand color
    When the colour system is generated
    Then it holds a control-edge color at 3:1 or more against each surface a control sits on, in light and dark, beside a lighter divider color

  Rule: Generated tokens drop into a project

    @integration @E.4
    Scenario: generated-tokens-validate-and-project-to-css
      Given a project
      When the colour and spacing generators' light files are placed in its design/tokens folder
      Then the project checks with no problem in the design folder
      And the tokens project to CSS

    @integration @H.2
    Scenario: writes-a-proposal-under-design-work-only-when-asked
      Given a project
      When the spacing generator runs with write for that project
      Then "design/work/spacing-0/tokens/space.json" holds the returned tokens
      And a second run with a different unit is refused because the file differs

    @integration @H.2
    Scenario: writes-a-proposal-apply-takes-in-a-project-with-no-design-folder
      Given a project with no design folder
      When the colour generator runs with write for that project
      Then "design/swash.json" holds "{}"
      And applying "colour-0" with a decision note writes "design/tokens/color.json"

    @system @D.2
    Scenario: generates-from-the-command-line
      Given a project
      When "swash-local generate --input {\"generator\":\"spacing\",\"input\":{\"unit\":4,\"shape\":\"linear\",\"steps\":3}}" runs in it
      Then it exits with 0 and prints the three space tokens

    @system @D.1
    Scenario: generates-through-the-servers-generate-tool
      Given the built local server started in a project
      When a client calls "generate" with the generator "colour" and the brand "#0e8f8f"
      Then every pair in the result's contrast report meets its floor

  Rule: Semantic colors keep one meaning each, apart from the brand
    A semantic color means one thing everywhere in the product (see the glossary). The colour generator makes the
    four core ones, success, warning, danger and info, and places them after the brand and the accent: each has a
    family (a center and a band that still reads as its meaning) and a collision distance that widens for saturated
    pairs, and one that lands too near the brand or the accent moves to the far edge of its own family. Each is a
    vivid fill with its "on" color and a text shade for words on the page. A semantic color the person set by hand
    is kept and its clashes reported, and a neutral direction tints the neutrals. From ThemeWorks'
    palette/semanticZones.ts and uniqueness.ts at 4a7aa7b.
    The acceptance scenarios are the owner's read of samples made by Claude with only the plugin.

    @unit @D.1
    Scenario: makes-the-four-core-semantic-colors
      Given a brand color and no other colors
      When the generate tool makes the system's colors
      Then it makes success, warning, danger and info, each with a light and a dark value and an "on" color, and reports the contrast of each

    @unit @D.1
    Scenario: moves-a-semantic-color-away-from-a-brand-near-it
      Given a red-orange brand color that collides with the danger family
      When the generate tool makes the system's colors
      Then danger moves to the far edge of its family, away from the brand, stays a crimson red, and the report names the move

    @unit @D.1
    Scenario: lets-warning-and-danger-share-a-color-when-asked
      Given a request that warning and danger share one color
      When the generate tool makes the system's colors
      Then warning and danger have the same value and the report says they share it

    @unit @D.1
    Scenario: keeps-a-semantic-color-on-convention-when-the-brand-is-far-from-it
      Given a blue brand color far from every semantic hue except info
      When the generate tool makes the system's colors
      Then success, warning and danger stay at their conventional hues, and info moves away from the brand

    @unit @D.1
    Scenario: gives-each-semantic-color-a-vivid-fill-and-a-text-shade
      Given an orange, a blue and a green brand color
      When the generate tool makes the system's colors
      Then each semantic color has a fill with its "on" color and a text shade that meets the text floor on the backgrounds, danger's fill is a crimson red that stands out from the ground, and warning's fill is a yellow with dark text

    @unit @D.1
    Scenario: keeps-a-semantic-color-set-by-hand-and-reports-a-clash
      Given a teal brand color and a success color set by hand to a teal near it
      When the generate tool makes the system's colors
      Then success keeps the color that was set, the report names its clash with the brand, and info is placed clear of it

    @unit @D.1
    Scenario: tints-the-neutrals-toward-a-chosen-direction
      Given an orange brand color, the scheme "dark-with-accent" and a warm neutral direction
      When the generate tool makes the system's colors
      Then the grounds, surfaces and ink carry the warm hue at a small chroma instead of pure gray

    @acceptance @D.2 @M.4
    Scenario: keeps-semantic-colors-for-their-meaning-in-an-orange-brand-app
      Given a brief for an app with an orange brand
      When Claude builds a screen with a saved toast, a form error and a delete confirmation
      Then each takes its semantic color with an icon or word, and none uses the orange brand

    @acceptance @D.7 @D.8
    Scenario: adds-a-project-semantic-color-for-a-meaning-of-its-own
      Given a brief for a budgeting app that shows money gained and lost
      When Claude settles the system's colors
      Then it proposes named gain and loss colors with their meaning, says how they relate to success and danger, and records them in the system
