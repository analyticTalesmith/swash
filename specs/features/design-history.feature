Feature: How a design changed, round by round
  As a person giving notes over several rounds, I want to see how each page looked before, which of my notes led to
  the next version, and go back, so that trying a change never costs me one I liked.
  Serves Review and revise.

  @integration @F.6
  Scenario: keeps-the-round-before-a-change
    Given a home page the person has seen and a saved note on it
    When the note is acted on
    Then the round holds the page as it was, its pictures and the note's words

  @integration @F.6
  Scenario: keeps-one-round-while-the-notes-are-worked-on
    Given a home page the person has seen and two saved notes on it
    When the notes are acted on one after the other
    Then there are two rounds: the page they saw, with both notes, and the page as it is now

  @system @F.6
  Scenario: shows-two-rounds-side-by-side
    Given a home page with three rounds
    When the person picks the first and the third in the review page
    Then both are shown at the same width, each with its date and the notes that followed it

  @acceptance @F.6
  Scenario: goes-back-without-losing-the-current-one
    Given a home page on its third round
    When the person says "go back to round 2"
    Then the page is as it was in round 2, other pages are unchanged, and round 3 can still be chosen

  @integration @F.6
  Scenario: says-what-else-would-change-before-going-back
    Given a home page whose earlier round used styles another page uses too
    When the person asks to go back to it
    Then nothing is written until they have heard which pages would change

  @integration @F.6
  Scenario: goes-back-only-inside-the-project
    Given a round whose record names a hidden file and a file outside the project
    When the person asks to go back to it
    Then neither file is written

  @integration @F.6
  Scenario: keeps-the-round-a-second-word-was-about
    Given a change the person has seen and answered with more words on the same note
    When that note is acted on again
    Then the round they answered is kept, with only the new words on it

  @integration @F.6
  Scenario: keeps-an-app-page-s-files-listed-after-it-was-first-shown
    Given a note on an app page whose source files are not yet listed
    When they are listed and the note is acted on
    Then the round they saw holds the files as they were before the change

  @integration @F.6
  Scenario: keeps-accepted-notes
    Given a note that led to a new round
    When the person accepts it
    Then the history still shows its words on the round they were said about

  @integration @F.6
  Scenario: keeps-the-other-pages-rounds-when-shared-files-go-back
    Given a home page whose earlier round used styles another page uses too
    When the person says the shared styles go back as well
    Then the other page's history still holds how it looked

  @integration @F.6
  Scenario: refuses-a-record-that-was-tampered-with
    Given a round whose copy was altered, and one that names a design file by another spelling
    When the person asks to go back to each
    Then nothing is written

  @integration @F.6
  Scenario: says-which-record-is-broken-and-shows-the-rest
    Given a page whose history file cannot be read
    When the board is written
    Then the review page is written, the file is named as a problem and is left as it was

  @integration @F.6
  Scenario: does-not-count-a-page-s-own-source-as-another-page
    Given app pages whose listed sources are HTML files, one sharing styles with this page
    When the person goes back on the first page
    Then only the shared file is asked about, under the other page's title

  @system @F.6
  Scenario: has-one-width-switch-for-history
    Given the history of a home page open on a laptop and on a phone
    When the person picks the other width at the top
    Then the pictures change to it, and there is no second switch
