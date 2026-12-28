Feature: Design guards for your project
  After Claude has designed a project, the design should hold when Claude is gone. Claude reads the project's stack
  and the tools it already runs, recommends the few guards worth their cost at its stakes, sets up only the ones
  the person says yes to in the project's own lint, tests and CI, and writes a short map of where the project keeps
  its design. Each guard says what it cannot see. (The command line's exit
  code on findings is in command-line-errors.feature.)

  @unit @G.12
  Scenario: ships-the-skill-and-reads-the-map
    Given the plugin's skills
    When the plugin is checked
    Then the guards skill is offered by the start skill and the build skill reads the project map first

  @acceptance @G.12
  Scenario: recommends-guards-that-fit-the-stack-and-the-stakes
    Given a product-level React project on Tailwind and shadcn with ESLint, Vitest, Playwright and a GitHub Actions workflow
    When the person asks Claude to keep the design from drifting
    Then Claude reports what the project already runs, recommends a rule in the existing ESLint against arbitrary values, an a11y lint plugin, and axe in the existing Playwright tests, each with its goal, cost and what it can't see, and changes nothing until the person says yes

  @acceptance @G.12
  Scenario: keeps-a-sketch-light-on-guards
    Given a sketch-level prototype
    When the person asks for design checks
    Then Claude recommends at most one cheap guard, says why more would cost more than it protects now, and names what to add if the stakes rise

  @acceptance @G.4
  Scenario: says-what-each-guard-cannot-see
    Given guards the person accepted
    When Claude sets them up
    Then each guard's output or config says what it doesn't check, and Claude's final message lists those gaps

  @acceptance @H.4
  Scenario: maps-where-the-project-keeps-its-design
    Given an Astro site with a global stylesheet, components in src/components and pages in src/pages
    When Claude runs the guards skill
    Then design/project-map.md names the stylesheet, the components and the pages folder by path, says how to run, build and test the site, holds no values, and the next making skill reads it before writing code

  @acceptance @G.12
  Scenario: changes-no-ci-without-a-yes
    Given a project with a CI workflow and a recommended set of guards
    When the person has not said yes
    Then no dependency is added and no config, hook or workflow file changes, and the recommendation is in the reply only

  @acceptance @G.12
  Scenario: adds-a-rule-to-the-existing-linter-rather-than-a-second
    Given a project linting its styles with stylelint
    When Claude recommends an off-system-values guard
    Then it proposes a stylelint rule in the existing config, never a second style linter
