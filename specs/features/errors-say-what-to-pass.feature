Feature: Errors say what to pass
  As Claude calling the tools, I want each refusal to name what the tool accepts, so I can correct the call on
  the next try instead of guessing.

  @unit @G.1
  Scenario: names-the-accepted-values-when-an-enum-is-wrong
    Given a generate call for spacing with unit 5
    When it is refused
    Then the error names 4 and 8

  @unit @G.1
  Scenario: lists-the-registers-when-one-is-unknown
    Given a generate call for directions with the register "trustworthy"
    When it is refused
    Then the error lists the registers it knows

  @unit @C.1
  Scenario: suggests-close-entries-for-a-missing-id
    Given the knowledge entry id "swiss-modern"
    When it is fetched
    Then the answer says it was not found and names up to three close ids, including swiss-international

  @unit @G.1
  Scenario: every-choice-in-a-tool-schema-names-its-values-when-wrong
    Given every tool's input schema
    When each field that accepts only a fixed set of values is given a value outside it
    Then each refusal names every value the field accepts

  @unit @C.1
  Scenario: names-the-kind-of-an-entry-asked-for-under-another
    Given the knowledge entry id "art-deco" asked for as a sector
    When it is fetched
    Then the answer says it is an aesthetic and suggests no other id

  @unit @C.1
  Scenario: suggests-only-entries-of-the-kind-asked-for
    Given the knowledge entry id "swiss-modern" asked for as a sector
    When it is fetched
    Then every suggested id is a sector

  @unit @C.1
  Scenario: suggests-close-entries-for-a-name-written-as-words
    Given the knowledge entry id "Swiss Modern"
    When it is fetched
    Then the close ids include swiss-international

  @unit @C.1
  Scenario: suggests-nothing-for-an-id-unlike-any
    Given the knowledge entry id "zzzz"
    When it is fetched
    Then no id is suggested

  @unit @G.1
  Scenario: says-how-to-list-the-aesthetics-when-an-excluded-one-is-unknown
    Given a generate call for directions excluding "swiss-modern"
    When it is refused
    Then the error says which knowledge-search call lists the aesthetics
