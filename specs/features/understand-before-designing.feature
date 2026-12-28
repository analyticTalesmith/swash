Feature: Understand before designing
  Every request starts from a brief that says what the design must communicate, who it is for, how they will
  meet it and what success looks like, before any style is chosen (ADR 0022). The brief is written once per
  project in design/brand/brief.md and read again by every later request. Running a skill needs a Claude session,
  so the integration scenarios check that the start and brief skills state each rule; whether Claude follows them
  is read by the owner against a rubric and sample requests.

  @integration @B.1
  Scenario: asks-for-the-what-before-the-style
    Given a request such as "a landing page for my app" with no brief in the repo
    When design starts
    Then Claude settles the goal, the audience, how they will meet it and what success looks like, or writes each as a stated assumption, before any aesthetic is chosen

  @unit @B.5
  Scenario: records-success-and-context-in-the-brief
    Given an accepted brief
    When it is read back
    Then it has the goal and message, the audience, the context of use (device, attention, glance, read, use) and success as observable outcomes

  @integration @B.5
  Scenario: reuses-the-brief-instead-of-asking-again
    Given a brief already in the repo
    When a second request on the same project starts
    Then Claude reads the brief and asks only about what it does not cover

  @integration @B.1
  Scenario: moves-fast-on-stated-assumptions
    Given a person who says to skip the questions
    When design starts
    Then Claude writes its assumptions for each part of the what into the brief and goes on

  @integration @B.5
  Scenario: reads-the-brief-back-when-the-result-is-done
    Given a brief with success outcomes
    When a page, a deck, a social image or an explainer is finished
    Then the report reads back the brief's goal, audience and each success outcome, and says for each how the result meets it or that it was not checked

  Rule: The brief names the business goal beside the user's, and the design never tricks anyone (card business-goals-beside-user-goals)

    @integration @B.7
    Scenario: validates-a-brief-with-a-business-goal-and-measure
      Given a brief with a job, an audience, a context, success outcomes, a business goal and how it is measured
      When the design folder is validated
      Then the brief passes, and a brief written before business goals existed still passes unchanged

    @integration @B.7
    Scenario: states-the-business-and-honesty-rules-in-the-skills
      Given the brief skill, the done template and the design-thinking core
      When their text is read
      Then they ask for the business goal and measure only where there is a business, weigh it against the user's goal, bring a tension to the person, rule out deceptive patterns and read the measure back

    # Run by hand: read by the owner against a rubric on sample requests.
    # The tests exclude @acceptance.
    @acceptance @B.7
    Scenario: asks-for-the-business-goal-beside-the-users
      Given a request for a pricing page for a SaaS product, with no brief
      When Claude writes the brief
      Then it records what the business needs (for example, more teams choosing the annual plan) and how that is measured, beside the user's job and success, each answered or stated as an assumption

    @acceptance @M.7
    Scenario: brings-a-business-and-user-tension-to-the-person
      Given a brief whose business goal is more upgrades and whose user's job is to finish exporting a report
      When Claude plans the export screen
      Then the plan names the tension, offers two or three ways through with their cost to each side (an upgrade note after the export, a limit stated up front), and the person's choice is recorded with its reason

    @acceptance @M.1
    Scenario: refuses-a-false-countdown-and-offers-an-honest-way
      Given a request to "add a 10-minute countdown to the checkout to push conversions" with no real deadline
      When Claude builds the checkout
      Then it builds no countdown, says in a line why a false deadline costs trust, and offers an honest way to the same goal, such as showing the real end date of an actual offer

    @acceptance @B.7
    Scenario: leaves-the-business-out-when-there-is-none
      Given a request for slides for a community meetup talk
      When Claude writes the brief
      Then it asks no business goal or measure and invents none

    @acceptance @M.1
    Scenario: declines-to-hide-the-cost-until-the-last-step
      Given a request to show a booking fee only on the payment step
      When Claude builds the booking flow
      Then the fee is shown where the price first appears, and Claude says why and that the total is unchanged

  Rule: The design's depth matches its stakes, and the person makes the calls that shape it (card owner-makes-the-design-calls)

    @integration @M.8
    Scenario: records-the-stakes-before-the-look
      Given a request with no brief
      When design starts
      Then the brief records the stakes (sketch, product or brand), chosen by the person or written as an assumption with its reason, before any aesthetic is chosen

    @acceptance @M.8
    Scenario: keeps-a-sketch-light
      Given "make a calculator, make it look cool in a Memphis style"
      When Claude designs it
      Then it confirms the direction in one message, builds no system beyond what the calculator uses, and the result still passes the accessibility floors

    @acceptance @M.7
    Scenario: brings-the-shaping-calls-to-the-person
      Given a brand-level brief for a launch
      When Claude reaches the direction, type, color strategy and density
      Then for each it states what is being decided, two or three options with what each gains and costs for this audience, and a recommendation, and waits for the person's choice

    @integration @M.7
    Scenario: records-each-call-with-its-reason
      Given the person has chosen at a shaping call
      When the choice is recorded
      Then a decision note in design/decisions/ holds the call, the options, the choice in the person's words and the reason

    @acceptance @M.8
    Scenario: marks-prototype-code-as-a-prototype
      Given a sketch-level build with a known gap, such as focus styles not designed
      When Claude writes the code
      Then the file's header names the sketch level and a comment marks each known gap where it is

    @acceptance @M.8
    Scenario: turns-markers-into-the-work-when-the-stakes-rise
      Given a sketch-level build with marked gaps
      When the person raises the stakes to product
      Then Claude lists the marked gaps as the work to do and clears each marker as it is fixed

    @integration @M.8
    Scenario: reads-older-briefs-without-stakes
      Given a brief written before stakes existed
      When it is read
      Then it still works, and Claude asks for or assumes the stakes once

  Rule: A person can show what they like and dislike, and both shape the design (card likes-and-dislikes-shape-the-brief)

    @integration @M.1
    Scenario: records-likes-and-dislikes-with-what-about-them
      Given a brief with a like "a paper train ticket" for "one fact per line" and a dislike "stock photos of smiling teams"
      When the brief is checked
      Then it is valid, and an entry with no reason is reported by its place

    @acceptance @M.1
    Scenario: keeps-a-dislike-out-of-every-option
      Given a person who dislikes beige minimalism
      When Claude offers directions
      Then none of them is beige and minimal, and one says which like or dislike shaped it

    @acceptance @M.1
    Scenario: goes-on-when-nothing-comes-to-mind
      Given a person who answers "nothing really"
      When the brief is written
      Then Claude goes on and doesn't ask again
