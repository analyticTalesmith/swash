Feature: Check named defaults
  As a person designing with Claude, I am told when a design falls into a common default of generated design,
  and asked for its reason or another choice, so that design is chosen on purpose rather than banned into the
  next default (ADR 0016). Style defaults are counted against each page's budget, and a reason recorded in
  design/reasons.md from the brand, the aesthetic, the sector or the brief answers one. The budget scenarios
  are from Prism's check-ai-tells.feature at e84c223.

  @integration @G.10
  Scenario Outline: counts-tells-against-the-page-budget
    Given the file "<file>" holding <source>
    When "<rule>" is checked with maximum "<maximum>"
    Then the finding is "<observed>" with message "<message>"

    Examples:
      | file | source | rule | maximum | observed | message |
      | page.html | <p>One</p><h2>A</h2><p>Two</p><h2>B</h2> | eyebrow-justified | 1 | Two | 2 eyebrows on this page, a common default of generated design (the budget is 1); record a reason for it from the brand, the aesthetic, the sector or the brief in design/reasons.md, or make another choice |
      | page.html | <p>One</p><h2>A</h2> | eyebrow-justified | default | One | 1 eyebrow on this page, a common default of generated design (the budget is 0); record a reason for it from the brand, the aesthetic, the sector or the brief in design/reasons.md, or make another choice |
      | page.html | <p>one two three four five six seven eight nine</p><h2>A</h2> | eyebrow-justified | default | none | none |
      | page.html | <img src="a.png" alt=""><h2>A</h2><img src="b.png" alt=""><h2>B</h2> | eyebrow-justified | default | none | none |
      | page.html | <p>One</p><h2>A</h2><p>Two</p><h2>B</h2><p>Three</p><h2>C</h2> | eyebrow-justified | 3 | none | none |
      | page.html | <span>No. 1</span><h2>A</h2> | numbered-non-sequence | default | No. 1 | 1 number label on this page, a common default of generated design (the budget is 0); record a reason for it from the brand, the aesthetic, the sector or the brief in design/reasons.md, or make another choice |
      | page.html | <p>Words</p><h2>A</h2> | numbered-non-sequence | default | none | none |
      | page.html | <ol><li><span>1</span><h2>A</h2></li></ol> | numbered-non-sequence | default | none | none |
      | site.css | .a { background: linear-gradient(red, blue); background-clip: text; } | gradient-text | default | .a | 1 gradient text on this page, a common default of generated design (the budget is 0); record a reason for it from the brand, the aesthetic, the sector or the brief in design/reasons.md, or make another choice |
      | site.css | .a { background: red; background-clip: text; } | gradient-text | default | none | none |
      | page.html | <p class="bg-clip-text bg-linear-to-r">Hi</p> | gradient-text | default | Hi | 1 gradient text on this page, a common default of generated design (the budget is 0); record a reason for it from the brand, the aesthetic, the sector or the brief in design/reasons.md, or make another choice |
      | page.html | <p style="background: linear-gradient(red, blue); background-clip: text">Hi</p> | gradient-text | default | Hi | 1 gradient text on this page, a common default of generated design (the budget is 0); record a reason for it from the brand, the aesthetic, the sector or the brief in design/reasons.md, or make another choice |

  @unit @G.10
  Scenario Outline: counts-rendered-tells-against-the-page-budget
    Given a snapshot with "<case>"
    When the rendered tell "<rule>" is checked
    Then it reports "<count>" findings

    Examples:
      | case | rule | count |
      | two rows | card-row-three | 1 |
      | one row | card-row-three | 0 |
      | nested | card-in-card | 1 |
      | one card | card-in-card | 0 |
      | side bar | card-side-bar | 1 |
      | all borders | card-side-bar | 0 |
      | shadows | card-shadow-most | 1 |
      | no shadows | card-shadow-most | 0 |
      | one shadowed card | card-shadow-most | 0 |
      | orange green | palette-orange-green | 1 |
      | orange only | palette-orange-green | 0 |
      | full band | card-side-bar | 0 |
      | chip in card | card-in-card | 0 |
      | button in card | card-in-card | 0 |
      | nav divider | card-side-bar | 0 |
      | lone pill | pill-badge-justified | 1 |
      | pills of one shape | pill-badge-justified | 0 |
      | count pill | pill-badge-justified | 0 |
      | pill in a tab | pill-badge-justified | 0 |
      | pill with a selected state | pill-badge-justified | 0 |
      | callout with a short line | pill-badge-justified | 0 |
      | small rounded badge | pill-badge-justified | 1 |

  Rule: A named default needs a reason the design package records (card named-defaults-with-reasons)

    @integration @B.2
    Scenario: asks-for-a-reason-for-an-unexplained-default
      Given a page with a cream background and a deep green accent, and a design package with no reason for them
      When the design check runs
      Then it reports the palette as a common default and asks for a reason or another choice

    @integration @B.2
    Scenario: accepts-a-default-the-package-gives-a-reason-for
      Given the same page, and a design package whose brand records cream and green as its own colours
      When the design check runs
      Then the palette is not reported, and the report names the reason it accepted

    @integration @B.2
    Scenario: reports-a-reason-that-names-no-source
      Given a design package whose reason for a default names no brand, aesthetic or brief
      When the design check runs
      Then the default is still reported, and the finding says the reason must name where it comes from

    # Run by hand: a real build from a brief, read by the owner. The tests exclude
    # @acceptance.
    @acceptance @B.2
    Scenario: builds-with-reasons-written-before-the-page
      Given a brief and the build skill
      When Claude builds a page
      Then the design package records each choice and its reason before the page's first file is written

  Rule: The named defaults match what plain builds fall into now (card measured-defaults, from the spike's twelve builds)

    @integration @G.10
    Scenario: reports-a-cream-page-with-deep-green-ink
      Given a page whose background is #F6F4EC with deep green #14312B ink and bands, and no recorded reason
      When the design check runs
      Then it reports the palette as a common default and asks for a reason or another choice

    @integration @G.10
    Scenario: reports-a-cream-page-with-a-marigold-accent
      Given a page whose background is #F6F2E9 with a marigold #F4B942 button, and no recorded reason
      When the design check runs
      Then it reports the palette as a common default and asks for a reason or another choice

    @integration @G.10
    Scenario: reports-an-eyebrow-above-the-headline
      Given the first slide of the spike's deck-2, with a spaced-capitals label above its headline
      When the design check runs
      Then it reports the label as a common default and asks for a reason or another choice

    @integration @G.10
    Scenario: leaves-a-cool-white-page-with-teal-alone
      Given a page whose background is #EEF2F3 with a teal #0D5C63 accent (the spike's health web app)
      When the design check runs
      Then the palette is not reported

    @integration @G.10
    Scenario: keeps-a-reasoned-cream-page-quiet
      Given the cream and deep green page, and design/reasons.md giving the brand as the reason for its palette
      When the design check runs
      Then the palette is not reported

  Rule: A pill or badge that states nothing is a named default (card decorative-pills-and-badges)

    @integration @G.10
    Scenario: reports-a-decorative-pill-on-a-social-image
      Given the spike's social-1, with a "Now launching" pill beside the brand name, and no recorded reason
      When the design check runs
      Then it reports the pill as a common default and asks for a reason or another choice

    @integration @G.10
    Scenario: leaves-status-badges-in-a-schedule-alone
      Given the spike's web-app-1, whose visits carry Done and Late badges
      When the design check runs
      Then the status badges are not reported

    @integration @G.10
    Scenario: keeps-a-reasoned-pill-quiet
      Given the social image's pill, and design/reasons.md giving the brief as the reason for it
      When the design check runs
      Then the pill is not reported
