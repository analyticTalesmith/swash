Feature: Kit and board agree on contrast
  As a person shown a brand kit, I need its colours to meet the floors its own pages hold them to, and the board
  and the kit to agree, in order to trust the verdict I'm shown.

  @integration @F.2
  Scenario: shows-the-same-verdict-on-board-and-kit
    Given a generated palette applied to the design folder
    When the board and the kit are written
    Then both list the same pairs with the same results, and a fresh palette shows no failures on either

  @integration @F.1
  Scenario: sets-kit-text-on-pairs-that-pass
    Given a generated palette applied to the design folder
    When the kit page is rendered and verified
    Then no text on the kit page falls below its contrast floor
