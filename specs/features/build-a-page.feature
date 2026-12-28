Feature: Build one page in the developer's own stack
  A developer asks Claude for a page in a named aesthetic and sector, and the plugin's design-build skill writes
  it as real UI in their stack: the aesthetic as the theme with a stated colour reason, the pieces the page needs
  made the product's own, a few signature components, and a page that names the knowledge entries it used.
  The skill run itself needs a Claude session, so this checks the committed output of one real run, made when a
  library's parts were themed and not restyled; that the page runs in the dev server and passes the design check is checked by hand at review.

  @integration @C.7
  Scenario: builds-a-page-in-the-users-stack
    Given the committed output of one skill run in a React project with Tailwind and shadcn, for a brief naming an aesthetic and a sector
    When the output is checked
    Then the theme holds the aesthetic's tokens and a stated colour reason, and the protected zones use the library's components
    And the page names the knowledge entries it used

  # Judged by a fresh run on a copy of a themed project. The test beside
  # this file pins that the skill names the stop.
  @acceptance @B.4
  Scenario: asks-before-changing-an-existing-theme
    Given a project with a theme in use on several pages
    When a person asks for one page in a different style
    Then Claude asks whether to scope the style to that page, add a theme, or change the site's theme, before writing any theme value

  # The pieces a page needs: judged by its trial against its rubric, on a
  # component set written for it. The guidance names no library.
  @acceptance @E.1 @E.4 @D.8
  Scenario: makes-a-piece-its-own-when-first-needed
    Given a project on a component library at the brand kit level, and a request for a page that needs four of its parts
    When Claude builds the page
    Then those four carry the system's look in every state and keep the library's keyboard behavior, those four show on the brand kit page once the project has design/tokens/ and under the review page's Components until then, and no other part of the library was restyled

  @acceptance @E.1 @D.8
  Scenario: the-next-piece-follows-the-standard
    Given that project in a fresh session, and a request for a screen that needs two of the four and one new part
    When Claude builds the screen
    Then it reuses the two, and the new part takes its shape, states and spacing from what they settled, with no second version of either and no value typed in its code

  @acceptance @D.8
  Scenario: leaves-a-library-as-it-is-when-asked
    Given a developer who says they are happy with their library's look
    When Claude builds a page
    Then only the library's theme values carry the brand, and no part of it is restyled

  @acceptance @E.1
  Scenario: asks-when-existing-pieces-disagree
    Given a project with two buttons that differ and no reason recorded
    When a new page needs a button
    Then Claude names both, says what settling on one would touch, and asks before changing either
