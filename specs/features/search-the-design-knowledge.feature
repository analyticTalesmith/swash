Feature: Search the design knowledge
  An agent searches the pattern library and gets, for each of the best few entries, the passage that matched
  (a requirement or a section), the passage's id, and the entry's registered sources: titles and links, never
  the sources' text. It can read one passage by its id, or one section by its heading. With no query it lists a
  kind, and it can keep only the aesthetics that name a register and a medium, as Prism's knowledge tool did.

  @unit @E1
  Scenario: splits-an-entry-into-passages
    Given the tree-view entry, with requirements and "##" sections
    When the corpus loads
    Then each requirement is a passage with the id "tree-view#<requirement id>" and its rule and when as text
    And each "##" section is a passage with the id "tree-view#<heading slug>"
    And an entry with neither is one passage, "<entry id>#about"

  @unit @E1
  Scenario: returns-the-best-passage-with-its-entry
    Given the corpus as committed
    When the agent searches "tree right arrow expand first child"
    Then the first result is tree-view
    And its passage is "tree-view#arrow-key-descent", with the passage's text

  @unit @E1
  Scenario: returns-each-entry-once
    Given a query that matches several passages of one entry
    When the agent searches
    Then that entry appears once, with its best-scoring passage

  @unit @E1 @J.4
  Scenario: attaches-registered-sources
    Given an entry with a sources register file listing two sources
    When a search returns that entry
    Then the result lists each source's id, title and URL, and none of the sources' text

  @unit @E1 @G.4
  Scenario: says-when-an-entry-has-no-sources
    Given an entry with no sources register file
    When a search returns that entry
    Then the result's sources are empty and it is marked unsourced

  @integration @E1 @C.1
  Scenario: reads-one-passage-by-its-id
    Given the knowledge tools over MCP
    When the agent reads "tree-view#arrow-key-descent" with knowledge-get
    Then it gets that passage's text, its entry's name and the entry's sources
    And reading "tree-view" still returns the whole entry

  @integration @C.1
  Scenario: lists-aesthetics-for-a-medium-and-register
    Given the shipped library
    When knowledge-search is asked for aesthetics with medium "web-app" and register "playful", with no query
    Then it returns every aesthetic listing both, in id order, and nothing else

  @unit @Q13
  Scenario: keeps-recall-at-5
    Given the golden queries, grown with ten component and flow queries before this change
    When the retrieval eval runs
    Then recall@5 by entry is at or above the baseline recorded before this change
