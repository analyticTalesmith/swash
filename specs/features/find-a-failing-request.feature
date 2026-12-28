Feature: Find a failing request
  As an operator, I find a failing request from the reference id a user sends me,
  so that support starts from evidence instead of guesswork.

  @integration @H2 @Q10
  Scenario Outline: shows-a-reference-id-on-every-error
    Given a request that will fail with <status>, which is <how>
    When the client sends it to the REST API
    Then the response body has a "ref" equal to the "x-request-id" header

    Examples:
      | status | how |
      | 400 | a contrast call with "fg" set to "not-a-colour" |
      | 401 | a tool call to the locked service with no token |
      | 404 | a call to a tool that does not exist |
      | 413 | a body over 64 KiB |
      | 500 | a tool whose run throws |

  @integration @H2 @Q10
  Scenario: finds-the-log-line-from-the-reference-id
    Given a tool call that fails with a 500
    When the operator searches the log lines for the response's "ref"
    Then exactly one log line matches
    And it names the route, the status and the duration
    And it contains none of the request body
