Feature: Review page
  As a person reviewing an artifact, I want to click a part of it and write my note there,
  so that each note points at the right part without my naming it. Serves Review and revise.
  From Prism's review-page.feature at e84c223, with the copies written by the board tool rather than the token
  projection.

  Rule: The board writes a review copy of each artifact

    @integration @F.4
    Scenario: writes-a-review-copy-of-each-artifact-with-the-board
      Given a project with tokens and two artifacts in design/work
      When the board is written
      Then each artifact has a review copy in "design/board/review/" named by its id
      And each copy holds the artifact's markup with its relative addresses rebased, the review panel and the tune panel, each with one inline script
      And the board links "Review" to each copy

    @integration @F.4
    Scenario: reports-a-stale-review-copy-and-removes-one-whose-artifact-is-gone
      Given a project with an artifact and a written board
      When the artifact's markup changes and the project is checked
      Then "generated-files-current" reports its review copy as stale
      When the artifact is deleted and the board is written
      Then its review copy is removed

  Rule: The review copy works in a real browser

    @system @F.4
    Scenario: picks-a-marked-part-pins-the-note-and-copies-it-in-the-review-format
      Given the review copy of a sample artifact opened from disk in a browser
      When the person clicks inside the part "hero", writes "The heading is too long for a phone." and adds it
      Then pin 1 sits at the top right corner of "hero" and the list holds the note
      When the person clicks an unmarked spot
      Then the panel says the spot has no name and no note box opens
      And the copied text is the review format naming the artifact, "hero", the window width and the note

    @system @F.4
    Scenario Outline: picks-several-parts-an-area-or-words
      Given the review copy of a sample artifact opened from disk in a browser
      When the person chooses the pick "<pick>" and <does>
      And writes a note and adds it
      Then the note points at <points at>, and its pin uses the <colour> pin colour

      Examples:
        | pick          | does                                                  | points at                                    | colour |
        | Several parts | clicks "hero" and "features", then "features" again, then "footer" | the parts "hero" and "footer", in that order | second |
        | Area          | drags a box inside "hero"                             | that box as percent of "hero"                | second |
        | Words         | drags across words inside "hero"                      | those exact words in "hero"                  | first  |

    @system @F.4
    Scenario: picking-several-parts-keeps-the-note-box-out-of-the-way-and-shows-what-is-picked
      Given the review copy of a sample artifact opened from disk in a browser
      When the person chooses Several parts and clicks "hero", "features" and "footer"
      Then no note box is open, each of the three is outlined with its id, and the tray lists "hero", "features" and "footer"
      When the person removes "features" from the tray and presses Write note
      Then the note box names "2 parts" with "hero, footer" and covers neither part

    @system @F.4
    Scenario: each-control-has-a-tooltip-saying-what-it-does
      Given the review copy of a sample artifact opened from disk in a browser
      When the person hovers "Words" for half a second
      Then a tooltip shows "Words" and "Select words on the page to note on them", wholly inside the window and not over the toolbar
      When the person tabs to "Area"
      Then the tooltip shows "Area" and "Drag a box over part of the page"

    @system @F.4
    Scenario: menus-close-when-the-person-clicks-away-moves-focus-away-or-presses-esc
      Given the review copy of a sample artifact opened from disk in a browser
      When the person opens Pin colours and clicks the page
      Then Pin colours is closed and nothing on the page is picked
      When the person opens Notes and presses Esc
      Then the list is closed and focus is on Notes
      When the person opens the move menu and tabs out of it
      Then the move menu is closed

    @system @F.4
    Scenario: words-shows-the-word-under-the-pointer-and-keeps-the-picked-words-highlighted
      Given the review copy of a sample artifact opened from disk in a browser
      When the person chooses Words and hovers a word in "hero"
      Then the panel says "Select words on the page to note on them.", that word alone is highlighted and no part is outlined
      When the person drags from that word across the next two words and lets go
      Then the note box quotes those three words and they stay highlighted while the person types the note

    @system @F.4
    Scenario: a-click-in-words-picks-one-word
      Given the review copy of a sample artifact opened from disk in a browser
      When the person chooses Words and clicks a word in "hero"
      Then the note box quotes that word alone

    @system @F.4
    Scenario: area-shows-the-box-and-the-part-that-will-hold-it-while-dragging
      Given the review copy of a sample artifact opened from disk in a browser
      When the person chooses Area and hovers "hero"
      Then nothing is outlined
      When the person presses inside "hero" and drags without letting go
      Then the box is drawn and "hero" is faintly outlined with its id

    @system @F.4
    Scenario: browse-lets-the-artifact-work-and-comment-picks
      Given the review copy of a sample artifact opened from disk in a browser, in Comment mode
      When the person switches to Browse and clicks a link inside a marked part
      Then the page follows the link and nothing is picked

    @system @F.4
    Scenario: the-note-box-never-covers-what-is-picked
      Given the review copy of a sample artifact opened from disk in a browser at widths 1280 and 390
      When the person picks each marked part in turn
      Then the note box and what is picked do not overlap, and the box is wholly inside the window

    @system @F.4
    Scenario: resizes-and-moves-an-area-with-its-handles
      Given the review copy with an area note on "hero" opened from its pin
      When the person drags the area's bottom right handle outward and drags the inside of the box to the left
      Then the box is larger and further left, still inside "hero", and the note's area holds the new percent values after Save
      When the person drags the top left handle past the part's edge
      Then the box stops at the edge of "hero"

    @system @F.4
    Scenario: changes-the-picked-words-with-their-handles
      Given the review copy with a note on two words in "hero" opened from its pin
      When the person drags the end handle across the next word
      Then three words are highlighted and the note box quotes all three
      When the person drags the start handle past the end handle
      Then one word stays highlighted and quoted
      When the person presses Cancel
      Then the note quotes the first two words again

    @system @F.4
    Scenario: adjusts-the-handles-from-the-keyboard
      Given the review copy with an area note on "hero" opened from its pin
      When the person tabs to "Resize area from bottom right" and presses the right arrow twice and Shift with the down arrow once
      Then the area is 2 percent wider and 10 percent taller

    @system @F.4
    Scenario: changes-the-parts-of-a-note-on-several-parts
      Given the review copy with a note on "hero" and "footer" opened from its pin
      When the person clicks "features" and removes "hero" in the tray, then saves
      Then the note points at "footer" and "features", in that order

    @system @F.4
    Scenario: moves-a-pin-clear-of-what-it-hides-and-it-follows-its-target
      Given the review copy with a note on "hero"
      When the person drags pin 1 40 pixels left
      Then pin 1 sits 40 pixels left of where it was and its note box did not open
      When the page scrolls by 100 pixels
      Then pin 1 moves with "hero"
      When the person presses pin 1 without dragging
      Then its note box opens

    @system @F.4
    Scenario: pressing-a-pin-changes-or-removes-its-note-and-the-rest-are-numbered-again
      Given the review copy with three notes added
      When the person presses pin 1, removes the note, then presses pin 1 again and changes its words
      Then two notes remain, numbered 1 and 2, and the first holds the new words

    @system @F.4
    Scenario: clicking-a-link-in-the-artifact-picks-it-instead-of-following-it
      Given the review copy of a sample artifact opened from disk in a browser
      When the person clicks a link inside a marked part
      Then the page has not navigated and the part is picked

  Rule: The toolbar can sit where the person wants it

    @system @F.4
    Scenario Outline: docks-the-toolbar-to-an-edge-and-makes-room-for-it
      Given the review copy of a sample artifact opened from disk in a browser 1280 wide
      When the person drags the toolbar grip to the <edge> edge
      Then the toolbar is a <shape> along that edge and the page is padded by its size on that side
      And no part of the artifact's flowing content sits under the toolbar

      Examples:
        | edge   | shape |
        | top    | bar   |
        | bottom | bar   |
        | left   | rail  |
        | right  | rail  |

    @system @F.4
    Scenario: fills-an-edge-while-dragged-over-it-and-returns-to-the-pointer-when-it-leaves
      Given the review copy of a sample artifact opened from disk in a browser 1280 wide
      When the person starts dragging the toolbar grip to the middle of the page
      Then the toolbar is a tilted pill under the pointer
      When the pointer moves over the right edge without letting go
      Then the toolbar, untilted, fills the 56px rail along the whole right edge, with the page not yet padded
      When the pointer moves back to the middle of the page without letting go
      Then the toolbar is a tilted pill under the pointer again
      When the pointer moves over the right edge again and the person lets go
      Then the toolbar is a rail along the right edge and the page is padded by 56px on the right

    @system @F.4
    Scenario: animates-between-the-pill-and-the-edge-unless-reduced-motion-is-asked-for
      Given the review copy of a sample artifact opened from disk in a browser 1280 wide, with no preference for reduced motion
      When the person drags the toolbar grip over the right edge
      Then the toolbar moves into the rail over about 220ms, part way there after 60ms
      When the browser asks for reduced motion and the person drags the toolbar grip over the top edge
      Then the toolbar is the full top bar at once

    @system @F.4
    Scenario: moves-the-toolbar-from-the-keyboard-and-remembers-the-place
      Given the review copy of a sample artifact opened from disk in a browser 1280 wide
      When the person presses the grip with Enter and picks "Right" from the menu
      And opens the review copy of another artifact
      Then the toolbar is a rail along the right edge there too

    @system @F.4
    Scenario: floats-the-toolbar-where-it-is-dropped-inside-the-window
      Given the review copy of a sample artifact opened from disk in a browser 1280 wide
      When the person drops the toolbar grip just left of the right drop zone, where the pill would run past the window's right edge
      Then the toolbar floats as a pill, wholly inside the window with a 16px gutter

    @system @F.4
    Scenario: keeps-the-toolbar-along-the-bottom-on-a-phone
      Given the review copy, with the toolbar docked to the left
      When the window is 390 wide
      Then the toolbar is a pill along the bottom with no grip and every control at least 44 by 44
      When the window is 1280 wide again
      Then the toolbar is a rail along the left edge

  Rule: The panel suits the person's setting and colours

    @system @F.4
    Scenario Outline: follows-the-light-or-dark-setting
      Given the review copy of a sample artifact opened in a browser set to <setting>
      Then the toolbar, note box and list use the <setting> colours whatever the artifact's own colours are

      Examples:
        | setting |
        | light   |
        | dark    |

    @system @F.4
    Scenario: changes-the-pin-colours-at-once-and-keeps-them
      Given the review copy with a note on one part and a note on an area
      When the person picks the pair "Red and ink" from Pin colours
      Then the first pin is red and the second is ink, each number in the colour that contrasts more, before the choice closes
      When the person picks "Your own" and sets the first colour to "#ffe45c"
      Then the first pin is that yellow with a near-black number
      And after reloading, a new note's pin keeps that colour, and a saved notes file holds no colour

  Rule: Saved notes wait in the inbox until they are records

    @integration @F.4
    Scenario: reports-each-review-notes-file-waiting-in-the-inbox
      Given a project with a review notes file in "design/feedback/inbox/" holding two notes
      When the project is checked
      Then "feedback-inbox-empty" reports that file as having 2 review notes not yet written as feedback records

    @integration @F.4
    Scenario Outline: names-the-file-and-field-of-a-bad-review-notes-file
      Given a review notes file in the inbox where <problem>
      When the project is checked
      Then it fails with a problem in that file at "<field>"

      Examples:
        | problem                                  | field          |
        | the artifact differs from the file name  | artifact       |
        | there are no notes                       | notes          |
        | a note's words are blank                 | notes.0.note   |
        | a note's width is not a whole number     | notes.0.width  |
        | there is an unknown field "priority"     | priority       |
        | a note gives both element and elements   | notes.0        |
        | a note quotes words and gives an area    | notes.0        |
        | a note's area is wider than 100 percent  | notes.0.area   |

    @integration @F.4
    Scenario: skips-another-file-in-the-inbox
      Given a project with a file "design/feedback/inbox/readme.txt"
      When the project is checked
      Then the coverage skips it as "not a review notes file"

  Rule: The review copy saves notes in a real browser

    @system @F.4
    Scenario: saves-notes-into-the-picked-design-folder
      Given the review copy of a sample artifact opened from disk in a browser that can write to a picked folder
      When the person adds a note on "hero", presses Save notes and picks the project's design folder
      Then a review notes file with that note is in "design/feedback/inbox/"
      And the panel says where it was saved and the list is empty

    @system @F.4
    Scenario: refuses-a-folder-that-is-not-this-project-s-design-folder
      Given the review copy of a sample artifact opened from disk in a browser that can write to a picked folder
      When the person adds a note, presses Save notes and picks another folder
      Then the panel says that is not this project's design folder and nothing is saved

    @system @F.4
    Scenario: names-the-folder-to-pick-and-saves-nothing-when-the-picker-is-cancelled
      Given the review copy of a sample artifact opened from disk in a browser that can write to a picked folder
      When the person adds a note, presses Save notes and cancels the picker
      Then the panel named the full path of the project's design folder before the picker opened
      And the panel says nothing was saved, nothing is downloaded and the note is still listed

    @system @F.4
    Scenario: downloads-the-notes-where-the-browser-cannot-write-to-a-folder
      Given the review copy of a sample artifact opened from disk in a browser without folder access
      When the person adds a note on "hero" and presses Save notes
      Then a review notes file with that note is downloaded under its review notes name

  Rule: One review page holds everything there is to judge

    @integration @F.4
    Scenario: puts-the-finished-pages-first
      Given a project with two built pages and a brand kit
      When the board is written
      Then the review page lists the two pages, then the brand kit, each by a plain name
      When an open set of options is added and the board is written
      Then the review page lists the options first, then the two pages, then the brand kit

    @integration @F.4
    Scenario: says-which-page-could-not-be-read
      Given a listed page whose address doesn't answer
      When the board is written
      Then the review page lists it with the reason, and the other pages are there

    @integration @F.4
    Scenario: leaves-a-settled-set-off-the-page
      Given a set of options whose choice is recorded in a decision note
      When the board is written
      Then the review page doesn't list that set

  Rule: The review page works in a real browser

    @system @F.4
    Scenario: saves-notes-from-several-pages-together
      Given the review page open in a browser with a note on the home page and one on the brand kit
      When the person saves
      Then both notes wait in design/feedback/inbox, each naming its page and the part it points at

    @system @F.4
    Scenario: moves-between-pages-from-the-keyboard
      Given the review page open on the first of three pages
      When the person presses the right arrow key twice
      Then the third page is shown, its name is announced, and notes on the first are kept

    @system @F.4
    Scenario: marks-up-a-page-a-framework-serves
      Given an app whose home page is drawn by script and its dev server running
      When the board is written with the page's address
      Then the review page shows the home page as drawn, and a note on its heading names the route and a selector for it

    @system @F.4
    Scenario: sends-a-choice-with-its-notes
      Given the review page open on a set of three options
      When the person marks B as the one to go with, pins a note on A's heading and saves
      Then the saved file names B as the choice in that set and holds the note on A with the part it points at

    @system @F.4
    Scenario: saves-notes-without-a-choice
      Given the review page open on a set of three options
      When the person writes a note about the whole of C and saves
      Then the note is saved for C, and the set has no choice

    @system @F.4
    Scenario: changes-the-choice-to-another-option
      Given a set where A is marked as the one to go with
      When the person marks B
      Then only B is marked

    @system @F.4
    Scenario: opens-the-list-from-the-place-s-name-on-a-phone
      Given the review page at a phone's width
      When the person presses the open place's name and picks another place
      Then the list closes and that place is open
