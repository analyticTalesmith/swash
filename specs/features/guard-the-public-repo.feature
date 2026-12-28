Feature: Guard the public repo
  The public repository is a release copy of a private one (ADR 0026). A scan finds secrets and private terms
  in every commit of a history, and a lint keeps the workflows from running untrusted code with the project's
  credentials. Findings name the place and the rule, never the matched text.

  @integration @Q4
  Scenario: reports-a-secret-only-an-old-commit-holds
    Given a repository whose second commit added a fake key and whose third commit deleted it
    When the history scan runs
    Then it reports the key with the second commit and the file's path

  @integration @Q4
  Scenario: passes-a-history-with-nothing-secret
    Given a repository whose commits hold no secret and no private term
    When the history scan runs
    Then it reports nothing and exits successfully

  @unit @Q4
  Scenario: refuses-a-workflow-that-runs-untrusted-code-with-credentials
    Given a workflow triggered by pull_request_target, or one that puts a pull request's title into a run step
    When the workflow lint runs
    Then it fails and names the workflow, the line and the rule

  @unit @Q4
  Scenario: passes-the-repository-s-own-workflows
    Given the workflows in this repository
    When the workflow lint runs
    Then it passes
