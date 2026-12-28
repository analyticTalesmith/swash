Feature: Design board
  As a solo developer or small team without a designer, I want to open one local page and see my tokens, brand kit,
  components, my own pages and the work in progress, with no server, kept current like the CSS,
  so that I can browse the system and review the work instead of reading files, and notice when something is off. Serves Document UI and UX, Start a system, and Review and revise.
  From Prism's system-board.feature at e84c223. Prism's token projection wrote the board; here the board tool
  writes it and its pages (the system module's project tool writes only the CSS), so "the project is projected"
  reads "the board is written". Each page carries the stamp of what it was made from, and the check judges it by
  that. Two small projects from Prism's samples (app-settings and web-landing) are the fixtures; Prism's rule
  that its samples ship a current board does not come, because Swash ships no sample boards.

  @integration @F.1
  Scenario: writes-the-system-board
    Given a design folder with a brand kit and components
    When the board is written
    Then the board page shows each token group and component with its states

  Rule: The board tool writes the board beside the CSS

    @integration @F.1
    Scenario: writes-the-board-with-the-css
      Given a project with a colour token file and no board
      When the board is written
      Then "design/board/index.html" is written, starting with the board's generated-file header
      And it links "../css/index.css" and has no script

    @integration @F.1
    Scenario: writes-the-same-bytes-twice
      Given a project with tokens, components, a contract, a flow, a brief, decision notes and pages
      When the board is written twice
      Then the second run lists "design/board/index.html" as unchanged

    @integration @F.1
    Scenario: leaves-a-hand-made-board-alone
      Given a project with tokens and a file "design/board/index.html" without the header
      When the board is written
      Then it fails with "design/board/index.html is not a generated file; move it, then run swash-local board"
      And nothing is written

    @integration @D.3
    Scenario: writes-an-options-only-board-before-a-system
      Given a project with layouts or directions in design/work and no token file
      When the board is written
      Then the board shows only the Layouts and Directions views

    @integration @D.3
    Scenario: removes-the-board-when-no-token-file-or-option-is-left
      Given a project with a written board whose token files and options are then deleted
      When the board is written
      Then "design/board/index.html" is removed

  Rule: The board shows the system views

    Background:
      Given a project with tokens, components, a contract, a flow, a brief, decision notes and pages
      And the board is written

    @integration @F.1
    Scenario: links-the-eight-views-in-order
      Then the board's navigation links "tokens", "brand-kit", "components", "pages", "stress", "layouts", "directions" and "work", in that order, each to a section with that id

    @integration @F.1
    Scenario: shows-each-token-with-its-sample
      Then the Tokens view has a row for "color.primary" with a swatch filled with its variable
      And a row for "text.body" with a type sample set at its variable
      And a row for "space.row" with a bar as wide as its variable
      And a row for "line.border" with a rule as thick as its variable
      And a row for "font.body-line-height" with two lines set at its variable
      And a row for "motion.fast" with a dot that travels over its variable when Play is on
      And a row for "easing.standard" with its curve drawn

    @integration @F.1
    Scenario: shows-the-brief-the-chosen-brand-kit-sheet-and-the-decisions
      Then the Brand kit view lists the brief's audience and registers
      And it previews the chosen brand-kit sheet from "../work/kit-a/index.html"
      And it lists the decision notes newest first

    @integration @F.1
    Scenario: shows-each-component-as-a-spec-card
      Then the Components view has a card for "text-field" with its states, its tokens, its contract's states table, its flow "rename-workspace" and its gaps

    @integration @F.1
    Scenario: shows-each-page-at-its-widths-with-a-way-to-open-it
      Then the Pages view shows "Settings" from "http://localhost:5173/settings" at 390 and 1280, each in a frame scaled to fit
      And it shows "Saved home" from "../../site/index.html" at the widths of its medium's canvases
      And each page has a link to open it in a new tab
      And the view says what a blank preview means

    @integration @F.1
    Scenario: escapes-the-project-s-text
      Given a component whose "Use it for" text holds "<script>alert(1)</script>"
      When the board is written
      Then the board holds that text escaped and no script element

  Rule: The palette shows every theme together

    Background:
      Given a project whose main theme is light, with "color.sand.100", "color.background" pointing at it, "color.surface", "color.foreground", "color.link", "color.primary" and "color.on-primary", and a dark theme overriding "color.background" and "color.foreground"
      And the board is written

    @integration @F.1
    Scenario: opens-the-tokens-view-with-one-panel-per-theme
      Then the Tokens view starts with a panel for "light" then one for "dark", each setting "data-theme" to its name and painted with "var(--color-background)"
      And it links "Open the brand kit" to "kit.html"

    @integration @F.1
    Scenario: shows-the-role-pairs-with-their-contrast
      Then each panel has a tile filled with "color.primary" holding its name in "color.on-primary", with its ratio and the floor it meets
      And "color.foreground" and "color.link" written on the ground and on "color.surface", each with its ratio worked out for that theme

    @integration @F.1
    Scenario: shows-a-specimen-from-the-tokens-that-exist
      Then each panel has a card on "color.surface" with a heading, body text, a link and a button filled with "color.primary"
      And under the card a key names the token that paints each part: "color.surface", "color.foreground", "color.link" and "color.primary"

    @integration @F.1
    Scenario: shows-the-reference-colours-as-strips
      Then each panel has a strip "sand" with a chip "100"

    @integration @F.1
    Scenario: leads-each-reference-band-with-its-base-step
      Then the light panel's "sand" band leads with step "100", the step the background uses, and its value

    @integration @F.1
    Scenario: says-which-roles-use-each-reference-step-in-each-theme
      Then the light panel marks the chip "sand 100" as used and lists it as used by "background"
      And the dark panel, whose "color.background" holds its own value, leaves "sand 100" unmarked

    @integration @F.1
    Scenario: lists-every-colour-token-across-the-themes
      Then the mode table has the columns "Token", "Tier", "light" and "dark"
      And "color.background" is a semantic token whose light cell says "→ color.sand.100" and whose dark cell holds the dark value
      And "color.primary"'s dark cell says "same"
      And each cell is labelled with its column, so a narrow screen can stack the row

    @integration @F.1
    Scenario: says-when-there-is-no-ground-token
      Given a project with colour tokens and none named "color.ground", "color.background" or "color.bg"
      When the board is written
      Then the panel says "No ground token (color.ground or color.background)."

    @integration @F.1
    Scenario: shows-each-theme-s-swatch
      Given a project with a dark theme overriding "color.background"
      When the board is written
      Then the Tokens view shows "color.background" with a light swatch and a dark swatch, each named

  Rule: Surface levels are found once and shown in order

    @unit @F.1
    Scenario: orders-nested-surface-levels-and-picks-the-base
      Given colour tokens "color.surface.overlay", "color.surface.base", "color.surface.sunken" and "color.surface.2"
      Then the surface levels are "color.surface.sunken", "color.surface.base", "color.surface.2" and "color.surface.overlay"
      And the surface is "color.surface.base"

    @unit @F.1
    Scenario: takes-the-bare-surface-first-and-leaves-other-names-alone
      Given colour tokens "color.surface", "color.surface-raised", "color.card", "color.surface-text" and "color.on-surface"
      Then the surface levels are "color.surface", "color.card" and "color.surface-raised"
      And the surface is "color.surface"

    @unit @F.1
    Scenario: shows-the-levels-as-a-rising-row-in-each-theme
      Given a palette with "color.background", "color.surface", "color.surface-raised", "color.surface-sunken", "color.foreground" and "color.muted"
      Then each panel has a row of levels "surface-sunken", "background", "surface" and "surface-raised", each filled with its level and naming the contrast of the text and the muted colour on it

    @unit @F.1
    Scenario: keeps-nested-levels-out-of-the-reference-strips
      Given a palette with "color.background", "color.surface.base", "color.surface.raised" and "color.foreground"
      Then no panel has a strip "surface" and its specimen card sits on "var(--color-surface-base)"

  Rule: The brand board shows the brand at a glance

    Background:
      Given a project whose brief is named "Lumen" with the registers "calm" and "warm", with "color.background", "color.surface", "color.foreground", "color.primary" and "color.on-primary", a dark theme, "font.display", "font.regular" at 400 and "font.strong" at 700
      And the board is written

    @integration @F.1
    Scenario: shows-the-brand-applied
      Then the brand board ends with "App icon", "Browser tab" and "Social card", the icon filled with "var(--color-primary)"

    @integration @F.1
    Scenario: sets-the-name-on-the-ground-on-each-role-and-in-each-theme
      Then the Brand kit view starts with a brand board whose first tile sets "Lumen" in "var(--font-display)" on "var(--color-background)" in "var(--color-foreground)"
      And a tile sets "Lumen" on "var(--color-primary)" in "var(--color-on-primary)"
      And a tile sets "Lumen" with "data-theme" "dark"

    @integration @F.1
    Scenario: sizes-the-colour-blocks-by-role
      Then the brand board's colour strip has blocks "background", "surface", "foreground" and "primary", in that order
      And the block "background" grows more than the block "primary"

    @integration @F.1
    Scenario: shows-each-weight-of-the-display-face-and-the-registers
      Then the brand board sets "AaBbCcDdEe" in "var(--font-display)" at "var(--font-regular)" and "var(--font-strong)", labelled "regular" and "strong"
      And it names the registers "calm" and "warm"

    @integration @F.1
    Scenario: draws-the-logo-in-each-on-colour
      Given the file "design/brand/logo.svg"
      When the board is written
      Then each tile's mark is a mask of the logo written in as a "data:image/svg+xml" address, filled with the tile's text colour, labelled "Lumen"

    @integration @F.1
    Scenario: takes-the-project-s-corner
      Then every brand tile, block and card has a corner of "var(--radius-panel)"

    @integration @F.1
    Scenario: says-how-to-add-a-mark
      Given a brief with no name and no logo
      When the board is written
      Then the tiles hold "Aa" and the board says "Add a name to the brief, or design/brand/logo.svg, to show the mark here."

  Rule: Empty views say what fills them

    @integration @F.1
    Scenario Outline: says-what-is-missing
      Given a project with tokens only
      When the board is written
      Then the <view> view says "<message>"

      Examples:
        | view       | message                                                           |
        | Components | No components yet. The document skill writes design/components/.   |
        | Pages      | No pages listed. Add them to "pages" in design/swash.json.         |
        | Brand kit  | No brief yet. The brief skill writes design/brand/brief.md.        |
        | Layouts    | No layouts yet. The layouts skill writes them to design/work/.      |
        | Directions | No directions yet. The directions skill writes them to design/work/. |
        | Work       | No open notes. The revise skill writes them to design/feedback/.    |

  Rule: The board shows the work views

    Background:
      Given a project with tokens, the layouts "grid-first" and "list-first" with "list-first" chosen by the decision "pick-list", the directions "calm" and "bold", and a build artifact "home-build"
      And the board is written

    @integration @F.1
    Scenario: shows-the-chosen-layout-first-with-its-decision
      Then the Layouts view shows "list-first" then "grid-first"
      And "list-first" is marked "Chosen" with the decision "pick-list" and its reason
      And "grid-first" is marked "Not chosen"
      And each is previewed from "../work/<id>/index.html" at its canvas width, with a link to open it

    @integration @F.1
    Scenario: shows-directions-with-their-aesthetic
      Then the Directions view shows "bold" and "calm", each with its aesthetic, marked "Not chosen"

    @integration @F.1
    Scenario: shows-each-artifact-in-one-view-only
      Then "home-build" is shown in the Work view only
      And no layout or direction is shown in the Work view

    @integration @F.1
    Scenario: shows-a-changed-note-before-and-after
      Given a changed note "tighter-heading" on the element "title" of "list-first", with its before copy
      When the board is written
      Then the Work view shows the note's words, its change and its target "list-first · title"
      And the copy's stylesheet "style.css" is linked as "../work/list-first/style.css"
      And its After preview is "../work/list-first/index.html"

    @integration @F.1
    Scenario: shows-an-open-note-with-only-its-current-page
      Given an open note "bigger-cta" on the route "/" and the selector ".cta", and a file "index.html"
      When the board is written
      Then the Work view shows "bigger-cta" with one preview, labelled "Now", of "../../index.html"

    @integration @F.1
    Scenario: leaves-accepted-notes-off-the-board
      Given an accepted note "done-already" on the element "title" of "list-first"
      When the board is written
      Then the Work view does not show "done-already"

    @integration @F.1
    Scenario: says-when-a-route-serves-no-project-file
      Given an open note "faster-search" on the route "/search" and the selector "input"
      When the board is written
      Then the Work view says "The screen at /search is not a file in the project; open the running page."

  Rule: The page list is checked

    @integration @F.1
    Scenario Outline: names-the-field-of-a-bad-page-entry
      Given a project whose swash.json lists a page where <problem>
      When the project is checked
      Then it fails with a problem in "design/swash.json" at "<field>"

      Examples:
        | problem                                         | field           |
        | it has both a url and a file                    | pages.0         |
        | its url is "https://example.com/"               | pages.0.url     |
        | its file does not exist                         | pages.0.file    |
        | it has no widths and swash.json names no known medium | pages.0.widths |
        | its id is used twice                            | pages.1.id      |
        | it has an unknown field "screenshot"            | pages.0.screenshot |

  Rule: A stale board fails the check

    @integration @F.1
    Scenario: reports-a-board-left-behind-by-a-token-change
      Given a project with a written board whose colour token then changes
      When the project is checked
      Then there is a "generated-files-current" finding at line 1 of "design/board/index.html" saying "is stale: it does not match design/; run the board tool"

    @integration @F.1
    Scenario: reports-a-board-left-behind-by-a-component-change
      Given a project with a written board whose component entry then changes
      When the project is checked
      Then there is a "generated-files-current" finding at line 1 of "design/board/index.html" saying "is stale: it does not match design/; run the board tool"

    @integration @F.1
    Scenario: lists-a-current-board-as-read
      Given a project with its CSS projected and its board written
      When the project is checked
      Then the coverage lists "design/board/index.html" as read with the format "generated-board"
      And there is no "generated-files-current" finding

  Rule: The board tool writes the stress pages of each saved page

    @integration @F.1
    Scenario: writes-the-four-stress-pages-of-a-saved-page
      Given a project with tokens and a saved page "home" at "index.html" in its page list
      When the board is written twice
      Then "design/board/stress/home/" holds "long.html", "empty.html", "translated.html" and "rtl.html", each the page with that stress after the generated-file header
      And the second run lists the four as unchanged

    @integration @F.1
    Scenario: removes-the-stress-pages-of-a-page-taken-off-the-list
      Given a project with a written board for a saved page "home"
      When "home" is taken off the page list and the board is written
      Then the four stress pages of "home" are removed

  Rule: The board works when opened from disk

    @system @F.1
    Scenario: opens-from-disk-and-shows-the-views-in-a-browser
      Given the board of the sample "app-settings" opened from disk in a browser
      Then its eight views are visible, no request fails, and no text overlaps at 390 and 1440 wide

    @system @F.1
    Scenario: draws-a-logo-when-opened-from-disk
      Given a project with "design/brand/logo.svg" whose board is opened from disk in a browser
      Then no request fails and the hero tile's mark is painted by the logo

    @system @F.1
    Scenario: shows-a-before-copy-with-its-own-styles
      Given the board of the sample "app-settings" opened from disk in a browser
      Then the Before preview of the note "who-sees-it-under-headings" loads "styles/settings.css" from the project
