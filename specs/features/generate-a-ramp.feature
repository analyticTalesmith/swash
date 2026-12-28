Feature: Generate a ramp
  As a developer building a system from a brand color, I get a ramp that contains my exact brand color, a grey
  ramp from a grey, and light and dark ends that lean warm or cool when I ask, so that every shade in the system
  is recognizably the brand's.

  @unit @D.3
  Scenario: keeps-the-brand-color-in-its-ramp
    Given a brand color such as #3048c9, in each style
    When a ramp is generated with the default saturation
    Then the anchor shade matches the brand color within 1 ΔE

  @unit @D.3
  Scenario: keeps-a-grey-seed-grey
    Given a grey such as #6b7385
    When a ramp is generated with the default saturation
    Then no shade is more saturated than the grey itself by more than a rounding error

  @unit @D.3
  Scenario: pushes-to-full-saturation-only-when-asked
    Given the brand color #3048c9
    When a ramp is generated with saturation set to vivid
    Then the shades match today's output, and the result reports the anchor's distance from the input

  @unit @D.3
  Scenario: leans-the-light-end-warm-and-the-dark-end-cool
    Given a neutral seed and ends set to light warm and dark cool
    When a ramp is generated
    Then the lightest shade's hue sits toward warm, the darkest toward cool, and the anchor shade is unchanged

  @unit @D.3
  Scenario: lands-a-very-dark-color-on-the-darkest-step
    Given a very dark color such as #000033, or a very light one such as #fdf8f0, in the default style
    When a ramp is generated with the default saturation
    Then it is the 950 shade (or the 50 shade), the other shades step evenly lighter (or darker) from it, and no shade is darker than the dark color (or lighter than the light one)

  @unit @D.1
  Scenario: gives-each-shade-a-color-the-screen-can-show
    Given the brand color #2563eb
    When a ramp is generated with the default saturation
    Then every shade's oklch is inside sRGB, and converts to the same hex the result reports

  @unit @D.1
  Scenario: writes-the-same-color-in-every-format
    Given a ramp for #2563eb
    When it is formatted as oklch, hex and css variables
    Then each shade names the same color in every format, within rounding

  @unit @D.1
  Scenario: keeps-the-anchor-exact-after-the-gamut-cap
    Given brand colors such as #3048c9, #6b7385 and #eee7db, in every style
    When a ramp is generated
    Then the anchor shade still matches the input within 1 ΔE

  @unit @D.1
  Scenario: says-when-the-brand-color-itself-is-outside-the-screen
    Given the color oklch(0.6 0.35 260)
    When a ramp is generated
    Then the result says the input is outside sRGB and how far its shown hex is from it

  @unit @E.4
  Scenario: writes-tailwind-v4-names-the-utilities-use
    Given a ramp named brand
    When it is formatted for Tailwind v4
    Then the theme defines --color-brand-50 to --color-brand-950, so bg-brand-50 works
