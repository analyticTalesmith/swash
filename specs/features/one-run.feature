Feature: One request runs every stage it needs
  A developer with a vague idea ("a landing page for my tutoring app", "a pitch deck for Friday") asks once
  and the start skill runs the stages the request needs, from the brief to a checked, finished result. It stops
  for the person only at the choices that are theirs (accepting the brief, accepting the system, picking a layout
  or direction), and says which choices Claude made. Running a skill needs a Claude session, so the integration
  scenarios check that the skill text states each rule; the real run is proved by the paid eval
  requests-reach-the-right-stage.

  @acceptance @B.1 @E.3
  Scenario: builds-a-checked-page-from-a-vague-request
    Given an empty project and the request "a landing page for my tutoring app"
    When the person accepts each stop with "yes"
    Then the run writes a brief, a system and a built page in one session
    And the page has been checked and had one fix pass, and the result names what was not checked

  @integration @C.7
  Scenario: plans-only-the-stages-the-request-needs
    Given a project with an accepted brief and system
    When the request is "a social image for our launch"
    Then the plan lists only the social-image stage

  @integration @H.2
  Scenario: stops-only-where-a-choice-is-the-persons
    Given the start skill's run plan
    When it says where the run waits for the person
    Then it names accepting the brief, accepting the system, and picking a layout or direction when those stages run
    And each stop shows the options with Claude's recommendation, so a plain "yes" moves on

  @integration @H.2
  Scenario: leaves-the-system-unaccepted-in-an-unattended-run
    Given an empty project and the request "just make me a pitch deck, no questions"
    When the run finishes
    Then the system is a proposal in design/work/, not accepted
    And the result lists each choice Claude made for the person

  @integration @H.2
  Scenario: does-not-take-a-check-passing-as-acceptance
    Given a run waiting at the system stop
    When the checks pass and the person has not answered
    Then the system is not accepted and the run waits

  @integration @G.10
  Scenario: ends-every-run-with-checks-a-fix-pass-and-what-was-not-checked
    Given the start skill's run plan
    When it says how a run finishes
    Then it runs the medium's checks and one render-and-fix pass
    And the result says what the checks did not cover

  @integration @B.1
  Scenario: each-stage-skill-says-how-to-return-to-the-run
    Given the plugin's stage and medium skills
    When a stage was started by the run
    Then each skill has one line sending the person back to the run in the start skill
