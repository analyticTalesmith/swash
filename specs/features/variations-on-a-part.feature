Feature: Variations on a part
  As a person who likes most of a page, I point at the part I'm unsure of and see it done several other ways, in
  place, so I can keep what works and change only that. Serves story F.7 (review and revise).

  Rule: A part is picked on the review page and asked for

    @system @F.7
    Scenario: asks-for-other-ways-to-do-a-part
      Given the review page open on the home page
      When the person picks the price block, asks for 7 other ways and saves
      Then the saved request names the page, the part, the number 7 and their words

    @system @F.7
    Scenario: moves-outward-from-the-picked-part
      Given a price picked inside the starter kit block
      When the person moves outward once from the keyboard
      Then the starter kit block is picked, and the bar names it and what it sits in

    @system @F.7
    Scenario: moves-back-inward-one-step
      Given a price picked inside the starter kit block
      When the person moves out to the first screen and presses the way back once
      Then the starter kit block is picked

    @system @F.7
    Scenario: asks-to-add-something
      Given the review page open on the home page
      When the person picks the price block, asks to add something, one way, and saves
      Then the saved request says what to add, and that one is enough

  Rule: A variation keeps the rest of the page

    @integration @F.7
    Scenario: changes-nothing-outside-the-part
      Given three variations of the price block on the home page
      When they are checked
      Then a variation that differs from the home page outside the price block is reported, with where

  Rule: Variations and options are answered on the review page

    @system @F.7
    Scenario: shows-the-variations-in-place-with-the-original
      Given three variations of the price block
      When the person opens them in the review page
      Then they flip between four versions of the home page, the original among them, at the same scroll position

    @system @F.7
    Scenario: puts-two-options-together
      Given a set of three options
      When the person asks to put A and C together with "A's layout, C's color" and saves
      Then the saved answer names A, C and their words, and the set stays open

    @system @F.7
    Scenario: picks-a-variation-or-keeps-the-original
      Given three variations of the price block
      When the person goes with B and saves, then goes with the page as it is and saves
      Then each saved choice names the page and the part, first B and then the original

    @system @F.7
    Scenario: sees-just-the-part-side-by-side
      Given three variations of the price block
      When the person compares them all
      Then four pictures show the part alone, the original first

    @system @F.7
    Scenario: shows-new-variations-after-a-reload
      Given the review page open on the home page with no variations yet
      When three variations are written and the person reloads
      Then the page as it is opens among its variations

    @system @F.7
    Scenario: takes-back-an-answer-before-saving
      Given a set of three options
      When the person asks to start over, takes it back and asks for more like this one
      Then the saved file holds only the second ask

    @integration @F.7
    Scenario: says-which-variations-cannot-be-shown
      Given a variation of a page that is not listed
      When the board is written
      Then it reports the variation's manifest and why

    # Claude makes these, so a person judges them; the tests exclude @acceptance.
    @acceptance @F.7
    Scenario: makes-variations-that-differ
      Given a request for 7 other ways to show a price block
      When Claude makes them
      Then no two are the same arrangement with different styling, and each label says what that one tries

  Rule: The list holds places, and the ways to do the open one sit above the page

    @system @F.4
    Scenario: lists-each-place-once
      Given a project with two pages, a component and a brand kit, and three other ways to do the home page's price
      When the person opens the review page
      Then the list holds those four places, and the home page says there are 4 ways to choose from

    @system @F.7
    Scenario: switches-between-the-ways-above-the-page
      Given the home page with three other ways to do its price, scrolled to the price
      When the person presses the second way in the row
      Then that way shows at the same scroll position, and the list still shows the home page as the open place

    @system @F.7
    Scenario: shows-no-row-where-there-is-nothing-to-choose
      Given the home page has other ways to do its price and the pricing page has none
      When the person opens the pricing page
      Then no row of ways is above it, and the arrow keys move between places

    @system @F.7
    Scenario: switches-between-two-parts-with-ways
      Given the home page has other ways to do its price and its header, and a note on the page as it is now
      When the person switches the row from the price to the header and presses the page as it is now
      Then the row holds the header's ways, and the page shows the same note once

    @system @F.7
    Scenario: keeps-choices-made-before-a-page-in-one-place
      Given three layouts to choose from and no finished page
      When the person opens the review page
      Then the list holds one place, "Choose a layout", and the row holds the three layouts
