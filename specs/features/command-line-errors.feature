Feature: Command line errors
  The local server's command line runs one tool in the folder it was started in. When a call is wrong, it says
  what was wrong and how to call it, and its usage lists every tool. For a hook or CI it can also end non-zero
  when the check has findings.

  @system @A.3
  Scenario: explains-a-second-argument-and-lists-the-tools
    When the command line is given a tool and a second argument
    Then the error explains how to pass the tool's input and lists every tool

  @system @A.3
  Scenario: names-the-field-of-input-a-tool-refuses
    When the command line runs knowledge-search with a one-letter query
    Then the error names the "query" field and the call ends as a usage error

  @system @G.12
  Scenario: fails-the-command-line-check-when-it-finds-a-problem
    Given a project with an accepted design folder and a component with a raw color
    When the check runs from the command line in the mode for hooks and CI
    Then it prints the finding with its fix and what it didn't cover, and exits non-zero; on a clean project it exits zero
