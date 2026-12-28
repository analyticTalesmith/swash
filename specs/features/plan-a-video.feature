Feature: A video is planned beat by beat before it is animated
  As a person who wants a video, I want to see the frames it lands on in order, at their own pace, and change
  that pace and order on the spot, so that I get the film I mean without waiting for one I don't.
  Serves Make and Review and revise.

  @system @F.4
  Scenario: plays-the-frames-for-the-time-each-rests
    Given a plan of three frames resting 2, 3 and 4 seconds
    When the person plays it in the review page
    Then each shows for its time, and the length says 9 seconds

  @system @F.4
  Scenario: changes-the-pace-and-order-without-claude
    Given that plan
    When the person rests the second frame 5 seconds and moves the third before it
    Then it plays that way at once, and the changed times and order are saved with their notes

  @system @F.4
  Scenario: leaves-a-note-on-a-move
    Given that plan
    When the person notes "too sudden" on the move between the first two frames
    Then the note names the move and both frames

  @integration @M.5
  Scenario: refuses-a-plan-with-a-gap
    Given a plan with a frame that has no picture and one that rests no time
    When it is checked
    Then both frames are named with what each needs
