Feature: YAML errors
  A malformed design file explains what the parser found, so a developer can fix it without guessing.
  From Prism's yaml-error.feature at e84c223.

  @unit @H.1
  Scenario: explains-text-after-a-quoted-list-item
    When front matter has text after a quoted list item
    Then the problem names the parser reason and line
