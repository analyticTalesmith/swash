Feature: Serve over stdio
  As an agent, I want to call Swash's tools over standard input and output with no session, so that any client
  on the 2026-07-28 protocol revision can use Swash on the user's machine, with nothing to install and no
  account. The plugin runs this local server in the project folder. The hosted server is built from the same
  registry but serves only the tools that may run anywhere, so it never touches a user's project (ADR 0015).

  @system @A.3
  Scenario: serves-the-registry-over-stdio
    Given the built local server started over standard input and output in a project folder
    When a client lists the tools and calls knowledge-search
    Then every registry tool is listed and the search answers with entries

  @system @A.3
  Scenario: answers-every-tool-with-its-example
    Given the built local server started over standard input and output in a project folder
    When a client calls every registry tool with its example input
    Then each answers without an error

  @system @A.3
  Scenario: answers-a-call-with-no-prior-handshake
    Given the built local server started over standard input and output in a project folder
    When a client calls "knowledge-search" as its first request
    Then the reply holds the answer as structured content and as readable text

  @system @A.3
  Scenario: writes-only-protocol-messages-to-standard-output
    Given the built local server started over standard input and output in a project folder
    When a client calls "knowledge-search"
    Then every line on standard output is a protocol message
    And any log text goes to standard error

  @system @A.3
  Scenario: returns-a-plain-error-for-bad-input
    Given the built local server started over standard input and output in a project folder
    When a client calls "knowledge-search" with a one-letter query
    Then the reply is a tool error with a sentence naming the "query" field

  @integration @A.3
  Scenario: the-hosted-server-serves-no-local-tool
    Given a registry with a tool that runs locally
    When the hosted server lists its tools
    Then that tool is not among them

  # Run by hand at review: CI has no Claude Code. The tests exclude @acceptance.
  @acceptance @A.3
  Scenario: works-from-claude-code
    Given Claude Code with the Swash plugin installed from this repo
    When the person asks it for design knowledge on a topic
    Then it calls the local server's knowledge-search and shows the entries it found
