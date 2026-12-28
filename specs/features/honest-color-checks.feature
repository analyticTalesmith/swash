Feature: Honest color checks
  As a developer relying on Swash's checks, I need a check to fail or say it can't judge rather than pass
  something it didn't measure, so that I can ship on a pass.

  @unit @D.1
  Scenario: judges-a-translucent-color-on-its-background
    Given the foreground rgba(0,0,0,0.5) on white
    When contrast is checked
    Then the ratio is the one for the blended color, about 4.0, and AA body text fails

  @unit @D.1
  Scenario: returns-the-new-ratio-with-a-fix
    Given a failing pair
    When contrast is checked with a fix requested
    Then the fix comes with the ratio and levels it reaches

  @unit @D.1
  Scenario: refuses-a-translucent-background
    Given a background with alpha below 1
    When contrast is checked
    Then the tool says it needs the opaque color underneath, and passes nothing

  @unit @F.3
  Scenario: tells-a-pair-everyone-confuses-from-a-color-vision-problem
    Given the pair #ff0000 and #ff0001
    When color vision is checked
    Then the result says the pair is indistinguishable for everyone, not only under a deficiency
