Feature: Directions are a seeded draw from knowledge
  As a user, I see two or three directions that differ and fit the brief: aesthetics drawn from the design
  knowledge that name the brief's registers and medium, repeatable from a seed. From the rule "Directions are a
  seeded draw from knowledge" of Prism's start-stages.feature at e84c223, drawn by the generate tool's
  directions generator from @swash/knowledge's aesthetics. The two refusals name other registers than Prism's,
  because Swash's library has more aesthetics for an app. The rest of start-stages.feature is the design module's
  and the plugin's.

  @unit @D.3
  Scenario: draws-distinct-aesthetics-that-serve-the-brief
    When directions are drawn for the registers "luxurious" and "editorial", the medium "web" and the count 3
    Then there are 3 directions with different aesthetics
    And each aesthetic names the medium "web" and the register its direction gives
    And the registers "luxurious" and "editorial" are both served

  @unit @D.3
  Scenario: draws-only-aesthetics-that-name-every-register-when-enough-do
    When directions are drawn for the registers "calm" and "technical", the medium "web" and the count 3 with each seed from 0 to 9
    Then every drawn aesthetic names both "calm" and "technical"
    And no draw has a note

  @unit @D.3
  Scenario: widens-to-fewer-registers-when-too-few-name-them-all-and-says-so
    When directions are drawn for the registers "bold" and "calm", the medium "web" and the count 3
    Then there are 3 directions with different aesthetics
    And a note says the drawn aesthetics name 1 of the 2 registers

  @unit @D.3
  Scenario: leaves-out-the-aesthetics-struck-as-wrong-for-the-product
    When directions are drawn for the registers "calm" and "technical", the medium "web" and the count 3, excluding "cyanotype-blueprint" and "aurora-ui", with each seed from 0 to 9
    Then no draw holds "cyanotype-blueprint" or "aurora-ui"

  @unit @D.3
  Scenario: refuses-an-excluded-aesthetic-that-does-not-exist
    When directions are drawn for the register "calm", the medium "web" and the count 2, excluding "no-such-look"
    Then it fails naming the field "exclude.0" and the id "no-such-look"

  @unit @D.3
  Scenario: gives-the-same-draw-for-the-same-seed-and-a-different-one-for-some-other-seed
    When directions are drawn twice for the register "playful", the medium "social-image" and the seed 4
    Then both draws are the same
    And some seed from 0 to 9 gives a different draw

  @unit @D.3
  Scenario: gives-nearby-seeds-different-first-picks
    When directions are drawn for the registers "calm" and "technical", the medium "web" and the count 3 with each seed from 0 to 9
    Then the first picks name at least 6 different aesthetics
    And the second picks name at least 4 different aesthetics

  @unit @D.3
  Scenario: spreads-the-draw-across-colour-approaches
    When directions are drawn for the register "bold", the medium "web", the count 3 and each seed from 0 to 9
    Then each pick after the first brings a scheme type the earlier picks did not use, when any eligible aesthetic left does

  @unit @D.3
  Scenario: adds-a-lens-the-aesthetic-pairs-with-when-asked
    When directions are drawn with lenses for the register "retro", the medium "web" and the count 3
    Then every lens given is one its aesthetic pairs with

  @unit @D.3
  Scenario: refuses-a-draw-with-too-few-aesthetics
    When directions are drawn for the register "handmade", the medium "app", the count 3 and "hand-drawn-line" excluded
    Then it fails saying only 2 aesthetics name the register and the medium, and to ask for 2

  @unit @D.3
  Scenario: says-what-to-change-when-no-count-can-be-drawn
    When directions are drawn for the register "handmade", the medium "app", the count 2 and "hand-drawn-line" and "hand-block-print" excluded
    Then it fails saying to choose other registers or another medium

  @unit @D.3
  Scenario: refuses-a-register-listed-twice
    When directions are drawn for the registers "calm" and "calm", the medium "web" and the count 2
    Then it fails naming the field "registers.1"

  @system @D.3
  Scenario: draws-directions-from-the-command-line
    When "swash-local generate --input {\"generator\":\"directions\",\"input\":{\"registers\":[\"calm\"],\"medium\":\"web\",\"count\":2}}" runs in a project
    Then it exits with 0 and prints two aesthetics
