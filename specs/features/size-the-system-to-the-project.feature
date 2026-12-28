Feature: Size the design system to the project
  As a developer on any front-end stack, I want Claude to settle how much system my project needs, create each token
  when a page first needs it, and name a deliberate departure as its own token, so that my values live in one place
  in my stack's own styling and I maintain no more system than I use.
  The guidance lives in the design-system skill. Every scenario is judged by the
  owner reading samples against a rubric. One integration scenario pins the wording the judgment rests on.

  @integration @D.8 @I.1
  Scenario: skills-name-the-levels-and-the-stack-neutrally
    Given the plugin's design-system and design-build skills
    Then design-system names the three system levels and says the level is recorded in design/reasons.md with its reason
    And design-system says when the token and component maps earn their place
    And design-build proposes the no-project stack with a reason, and no longer proposes React, Vite, Tailwind and shadcn unconditionally

  @acceptance @E.4 @D.8
  Scenario: themes-a-library-without-a-token-library
    Given a project on a component library the developer is happy with as it is, and a brand color
    When Claude sets up the look
    Then it writes the brand's values into the library's own theme variables in the one place the library reads them, writes no token files and no maps, and records "library defaults, themed" and the reason in design/reasons.md

  @acceptance @D.8
  Scenario: settles-how-much-system-before-the-first-token
    Given a request for a second page in a project with no design folder
    When Claude plans it
    Then it says which level the project needs (library defaults themed, a brand kit, or a growing system) and why in a line, asks when the request doesn't settle it, and records the answer before writing any value

  @acceptance @E.1 @D.8
  Scenario: creates-a-token-the-first-time-a-role-needs-one
    Given a growing system with no token for a muted caption color, and a page that needs one
    When Claude builds the page
    Then it proposes one token named for the role with a description of when to use it, uses it by name, and a later page that needs a muted caption uses the same token

  @acceptance @E.4 @D.8
  Scenario: changes-a-value-in-one-place
    Given a brand kit whose primary color is used across five pages
    When the person changes the primary color
    Then only the token changes, the projection is regenerated, every page shows the new color, and no page file is edited

  @acceptance @D.8
  Scenario: names-a-deliberate-departure-for-its-purpose
    Given a brand kit and a request for a promotional banner in a warmer accent than the kit's
    When Claude builds the banner
    Then it adds a token named for the banner's accent, describing what it departs from and why, uses it by name, leaves the kit's accent unchanged, and the check finds no off-system value

  @acceptance @I.1
  Scenario Outline: speaks-of-the-project-stack
    Given a project styled with <styling> and <library>
    When Claude writes the system's values into it
    Then the values land where <styling> keeps them, by role names, and nothing in Claude's plan or reply assumes a stack the project doesn't use

    Examples:
      | styling                     | library   |
      | plain CSS custom properties | none      |
      | SCSS variables              | Bootstrap |
      | Tailwind v4                 | shadcn    |
      | an Astro global stylesheet  | none      |

  @acceptance @E.1
  Scenario: reuses-a-token-instead-of-adding-a-near-twin
    Given a growing system with color.text.muted, and a page that needs gray caption text
    When Claude builds the page
    Then it uses color.text.muted, and proposes no new token whose value and role nearly match an existing one

  @acceptance @D.8
  Scenario: asks-before-treating-an-odd-value-as-a-departure
    Given a component in the repo with a color close to, but not equal to, the kit's accent and no reason recorded
    When Claude works on that component
    Then it asks whether the difference is chosen, and moves the component onto the kit's token or a purpose-named token by the answer, never leaving the raw value
