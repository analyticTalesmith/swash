Feature: Keep the library original
  The curator adds a library entry and its sources to the sources register, and runs the originality check. It
  passes the entry, or names the entry, the source and the line where the shared wording is, without printing
  the source's text at length. Entries are our own synthesis of at least two sources (ADR 0012).

  @unit @J.4
  Scenario: passes-an-entry-written-in-its-own-words
    Given an entry that states the same rules as its two cached sources in different wording
    When the originality check runs
    Then it passes the entry

  @unit @J.4
  Scenario: refuses-an-entry-that-shares-a-long-run-of-wording
    Given an entry containing a 12-word sentence that appears in one of its sources
    When the originality check runs
    Then it refuses the entry
    And it names the entry, the source id and the line, and shows at most the first few shared words

  @unit @J.4
  Scenario: allows-a-short-attributed-quote
    Given an entry quoting 10 words from a source in quotation marks, followed by the source's id
    And the source's licence in the register allows quotation
    When the originality check runs
    Then it passes the entry

  @unit @J.4
  Scenario: refuses-a-quote-from-a-source-whose-licence-forbids-reuse
    Given an attributed 10-word quote from a source registered as "facts only"
    When the originality check runs
    Then it refuses the entry and names the source's licence

  @unit @J.4
  Scenario: checks-an-aesthetic-without-a-sources-register
    Given an aesthetic with no sources register, and a UX entry with no sources register
    When the originality check runs over both
    Then the aesthetic passes as our own synthesis
    And the UX entry is still refused for having no register

  @unit @J.4
  Scenario: checks-a-sector-without-a-sources-register
    Given a sector entry with no sources register
    When the originality check runs over it
    Then the sector passes as our own synthesis

  @unit @J.4
  Scenario: refuses-an-entry-with-fewer-than-two-sources
    Given an entry with one registered source
    When the originality check runs
    Then it refuses the entry and says it needs at least two independent sources

  @unit @J.4 @G.4
  Scenario: reports-an-entry-it-could-not-check
    Given an entry whose sources are registered but not in the local cache
    When the originality check runs
    Then it lists the entry as not checked, with the missing sources
    And the run does not report the entry as passing

  @unit @J.4
  Scenario: checks-a-prose-file-against-its-folders-sources
    Given a folder register listing two sources, and a prose file under that folder sharing 8 words with one of them
    When the check runs over that folder
    Then the file is refused, naming the line and the source

  @unit @J.4
  Scenario: passes-a-folder-of-our-own-work
    Given a folder register marked as our own work, and prose files under it
    When the check runs over that folder
    Then every file passes as our own work, with no source comparison

  @unit @J.4 @G.4
  Scenario: refuses-prose-with-no-register
    Given a prose file under a folder with no register
    When the check runs over that folder
    Then the file is refused, saying it needs a register

  @unit @J.4
  Scenario: skips-code-and-data
    Given a folder register and a .json, .mjs and .csv file under that folder
    When the check runs over that folder
    Then those files are not read and are not counted as passed

  @unit @G.4
  Scenario: gives-up-on-a-stalled-source
    Given a registered source whose server never answers
    When the check fetches sources
    Then the fetch stops after its timeout, and the source is listed as not cached
    And the entries that need it are reported as not checked

  @unit @J.4
  Scenario: refuses-to-follow-a-redirect-to-another-host
    Given a registered source that redirects to another host
    When the check fetches sources
    Then it does not fetch the other host, and lists the source as not cached with the reason

  @unit @J.4
  Scenario: reads-the-file-types-its-register-opts-into
    Given a folder register that lists ".ts" and ".yaml" as files to read, and a .ts, a .yaml and a .json file under it
    When the check runs over that folder
    Then the .ts and .yaml files are read and checked, the .json file is not, and the register itself is not

  @integration @J.4
  Scenario: refuses-a-skill-that-copies-a-registered-source
    Given a skill file with a passage that repeats a registered source's wording
    When the originality check runs over the plugin's skills
    Then it fails and names the file, the passage and the source

  @integration @J.4
  Scenario: passes-guidance-written-in-our-own-words
    Given the plugin's skills and the registers of their sources
    When the originality check runs over them
    Then every file passes or is listed as not checked with the reason, never as passing unread

  # Run by hand at review, with the sources fetched: it needs the network and the
  # real folders. The test excludes @system.
  @system @J.4
  Scenario: finds-no-copied-wording-in-experiments-and-reference
    Given the held-out suites, the design package and the reference notes, with the sources they were written from
    When the originality check runs over those folders
    Then nothing is refused
