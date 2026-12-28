Feature: Think before the look
  As a person asking Claude for a deck, a carousel, a report or an app screen, I want it to decide what the piece
  must get across, to whom, and what each slide, frame, section or screen is for, before it picks a look, so that
  what I get looks intentionally designed rather than generic and cluttered.
  As an LLM making a design, I want one short statement of what we want, why, and what success and failure look
  like, with questions and examples rather than prescribed rules, so that I can design on purpose in any medium.
  The core lives in plugin/skills/design-start/thinking.md and every making skill links it (accepted 2026-12-19). The acceptance scenarios are judged by the owner reading samples.

  @acceptance @M.1
  Scenario: answers-the-core-questions-before-the-look
    Given an accepted brief and a request to make a page, screen, deck, image or document
    When Claude plans it
    Then the plan answers the core questions in a few lines each before any palette, type or layout choice,
    and an answer the brief doesn't give is written as a stated assumption

  @acceptance @M.1
  Scenario Outline: sizes-each-unit-to-one-beat
    Given a request for a talk deck <brief>
    When Claude plans the arc
    Then <the plan>

    Examples:
      | brief                                                    | the plan                                                                                                                                                              |
      | introducing color to designers                            | has one slide whose beat is that people across languages sort colors into a small shared set of categories, revealing the list in steps, and no run of one slide per color |
      | that is a deep dive on each basic color category          | gives each color its own slide and says why: each one carries its own beat                                                                                         |
      | whose draft puts the categories, light physics and contrast advice on one slide | splits that slide into one beat each, ordered so each earns the next                                                                                 |

  @acceptance @M.1
  Scenario: designs-the-add-expense-moment-for-its-job
    Given a budgeting app used on a phone, often just after paying, and a request for adding an expense
    When Claude builds the screen
    Then it opens on the amount with a number pad, offers recent categories to tap, takes today as the date and
    keeps save within thumb reach; split, repeat and notes sit one step away; and adding a subscription also asks
    how often it renews and when it next charges

  @acceptance @M.2
  Scenario: earns-each-element-on-the-first-screen
    Given a landing page hero with a pill, a headline, a subheadline, three actions, four badges, a logo strip,
    two floating product cards and a gradient blob
    When Claude's editing pass runs
    Then every kept element has its job for this audience written beside it, the hero has one focal point and one
    primary action, and Claude lists each cut in one line with its reason so the person can ask for it back

  @acceptance @M.1
  Scenario: makes-interactive-surfaces-read-as-interactive
    Given a settings screen in a clean SaaS look whose cards, list rows and fields sit on the page background
    When Claude plans and builds it
    Then each surface a person can act on is distinct from the background by elevation, fill or edge, and the plan
    says how; a brief or aesthetic that calls for flat keeps it flat and names what marks the interactive parts instead

  @acceptance @M.3
  Scenario: offers-a-click-path-where-dragging-is-needed
    Given a screen where people reorder or move items by drag and drop
    When it is built
    Then the same job can be done with single clicks or taps (pick, then place, or move up and down) and by
    keyboard, the result is announced to screen readers, and the targets fit a thumb

  @acceptance @M.3
  Scenario: adds-no-second-path-nobody-needs
    Given a screen whose actions are single taps or clicks on clear, well-sized targets
    When it is built
    Then each action has one way to do it, and no duplicate menus, shortcuts or gestures are added for show

  @acceptance @M.1
  Scenario: answers-the-doubt-at-the-step
    Given a step that asks for money, personal data or something hard to undo
    When it is built
    Then what reassures the person (the cost, what happens next, how to undo, who sees the data) is at that step,
    and proof the brief doesn't give is a marked gap, never invented

  @acceptance @M.4
  Scenario Outline: keeps-the-chosen-aesthetic-professional
    Given a brief for <job> in <aesthetic>
    When Claude builds it
    Then it reads plainly as <aesthetic>, the plan names where the aesthetic is spent and where it holds back, and
    <what holds>

    Examples:
      | job                                         | aesthetic                    | what holds                                                                                             |
      | a launch page for a student design tool      | Memphis postmodern           | the shapes and color live in the hero and section breaks, body text stays calm and at the floor, one action reads first |
      | an architecture studio's project page        | raw black-and-white minimalism | hierarchy comes from size, weight and space, focus and action states stay visible, nothing a visitor needs to act is cut |

  @unit @M.1
  Scenario: links-the-core-from-every-making-skill
    Given the plugin's skills that make or change a design
    When the plugin is checked
    Then each one points to the shared core before its own steps, and the core's text lives in that one file
  @acceptance @M.1
  Scenario: keeps-the-core-answers-short-for-a-small-request
    Given a one-image or one-screen request with a clear brief
    When Claude plans it
    Then each core answer is a line or two that changes a choice, and an answer that changes nothing is left out

  @acceptance @M.2
  Scenario: keeps-expression-that-has-a-reason
    Given an immersive aesthetic whose texture and motif are recorded in the plan with their reason
    When the editing pass runs
    Then they stay, and only elements with no named job are cut, so restraint never flattens a chosen look
