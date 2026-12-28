Feature: The review page and Claude hear each other
  As a person designing with Claude, I want to send what I think from the page I'm looking at,
  so that I stay with the design instead of carrying messages between a page and a chat.
  Serves Review and revise. The limits on the address are ADR 0025's.

  @system @F.4
  Scenario: sends-a-note-without-picking-a-folder
    Given the review page opened from its address
    When the person pins a note and presses "Send to Claude"
    Then the note is in the project and the page says Claude has it

  @system @F.6
  Scenario: shows-the-rounds-from-its-address
    Given the review page opened from its address, on a page with two rounds
    When the person opens its history
    Then each round's picture is shown, and nothing else of design/history is given out

  @system @F.4
  Scenario: sends-a-note-about-a-moment-of-the-running-app
    Given the review page from its address, showing a running app live
    When the person notes the moment and sends it
    Then the note is in the project, and the check tool reads it

  @system @F.4
  Scenario: says-when-claude-is-not-listening
    Given the review page with no session waiting for it
    When the person sends a note
    Then the page says the note is kept and how to wake Claude

  @system @F.4
  Scenario: lists-what-will-be-sent-before-it-goes
    Given notes on two pages and a third the person takes back in the list
    When the person sends what is listed
    Then only the two reach the project, and a half-written note stays open

  @system @F.7
  Scenario: shows-each-version-as-it-arrives
    Given a request for three other ways to do the price
    When the first version is written
    Then it appears in the page without a reload, and the page says two are still coming

  @system @F.11
  Scenario: adds-an-arriving-way-without-moving-the-person
    Given the connected review page with a note half written on one way of the price
    When another way of the price arrives
    Then it is last in the row and marked New, and the way being looked at, its scroll position and the note are unchanged

  @system @F.4
  Scenario: keeps-the-person-s-place-when-work-arrives
    Given a half-written note on the home page
    When another page changes
    Then the note, the page and the scroll position are as they were

  @system @F.4
  Scenario: waits-with-a-new-version-of-the-page-being-looked-at
    Given a note not yet sent on the home page
    When the home page changes
    Then it says so and stays as it was until the person asks for the new version, which keeps the note

  @system @F.4
  Scenario: loses-nothing-unsent-on-a-reload
    Given a note, a half-written one and a choice, none of them sent
    When the person reloads
    Then all three are as they were

  @system @F.4
  Scenario: answers-a-question-in-the-page
    Given Claude has asked "Which bottle comes first?"
    When the person answers in the page
    Then the answer is in the project with its question, and the question is gone from the page

  @system @F.4
  Scenario Outline: says-only-what-it-knows-about-claude
    Given the review page, connected
    When <what happens>
    Then the page says "<line>"

    Examples:
      | what happens                                                   | line                                                                                                              |
      | Claude says it is working on the price                         | Claude is working on the price.                                                                                   |
      | Claude takes notes and says nothing, while not listening       | Claude has your notes.                                                                                            |
      | Claude is working, not listening, and more notes are sent      | Claude is working on the price. Your new notes are kept until it can take them.                                   |
      | Claude says nothing more for five minutes                      | Claude is working on the price. No word for a few minutes: say anything in the chat to ask.                       |
      | Claude says it is ready and listens                            | Ready: three ways to do the price                                                                                 |
      | the session ends                                               | This page isn't connected to Claude. Ask in the chat to open the review page again.                               |

  @integration @F.4
  Scenario Outline: refuses-anything-but-the-person-s-own-page
    Given the review page being served
    When notes arrive <from>
    Then they are refused and nothing is written

    Examples:
      | from                                    |
      | from a page of the project              |
      | from another website                    |
      | with the right secret and another origin |
      | with no secret                          |
      | under a made-up host name               |

  @system @F.4
  Scenario: a-project-page-cannot-send-for-the-person
    Given a project page whose script makes up a note
    When the person has not pressed "Send to Claude"
    Then nothing reaches the project

  @integration @F.4
  Scenario: serves-only-what-the-board-lists
    Given the review page being served
    When a file the board doesn't use is asked for
    Then it is refused

  @integration @F.4
  Scenario: stops-listening-when-the-session-ends
    Given the review page being served
    When the session ends
    Then the address no longer answers

  # The owner does this one; the tests exclude @acceptance.
  @acceptance @F.7
  Scenario: a-round-without-leaving-the-page
    Given a finished home page open in the review page
    When the person asks for three ways, picks one and asks for a change to it
    Then all of it happens without saving a file, reloading or explaining in the chat
