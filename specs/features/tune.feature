Feature: Tune tokens
  As anyone keeping a design system with an agent, I want to move sliders over my palette and my real pages and keep what I like
  as a token proposal, so that I can tune the system by eye without editing token files. Serves Review and revise.
  From Prism's tune.feature at e84c223, with the pages written by the board tool rather than the token projection.

  Rule: The pages are written with the board

    @integration @F.2
    Scenario: writes-the-brand-kit-page-and-a-tune-copy-of-each-saved-page
      Given a project with token files and a saved page "home" at "index.html" in its page list
      When the board is written
      Then "design/board/kit.html" and "design/board/tune/home.html" are written with the generated-file header
      And each holds one classic inline script with the token files as data and no "fetch"
      And the board links "Open the brand kit" to "kit.html" and the page "home" links "Tune" to "tune/home.html"

    @integration @F.2
    Scenario: the-brand-kit-page-is-the-guidelines-document-and-lists-the-tokens
      Given a project with colour, font and space tokens
      When the board is written
      Then "design/board/kit.html" has the sections "cover", "voice", "logo", "colour", "type", "pictures", "components", "mediums" and "approval", in that order, each linked from its header
      And it holds the brand board and the tune panel
      And "colour" shows each colour as a swatch, "type" lists "font" and "components" lists "space", each in a collapsed detail

    @integration @F.2
    Scenario: a-part-with-no-tokens-says-what-to-add-and-other-tokens-follow-the-components
      Given a project with colour and motion tokens
      When the board is written
      Then "type" says "No type tokens yet. Add design/tokens/font.json."
      And the section "components" lists "motion"

    @integration @F.2
    Scenario: removes-a-tune-page-left-by-an-older-version
      Given a project with a written board holding a generated "design/board/tune.html"
      When the board is written
      Then "design/board/tune.html" is removed

    @integration @F.2
    Scenario: a-review-copy-offers-the-tune-panel
      Given a project with an artifact "layout-a" in "design/work"
      When the board is written
      Then "design/board/review/layout-a.html" holds the Tune panel and a "Tune" button on the review toolbar

  Rule: The kit page shows the components the kit paints

    @unit @F.2
    Scenario: draws-the-standard-set-from-the-colour-roles
      Given colour tokens "color.primary", "color.on-primary", "color.background", "color.foreground", "color.border" and "color.danger"
      When the components are drawn
      Then there is a figure for each of "Button", "Field", "Switch", "Tabs", "Alert", "Card" and "Table", in that order
      And the button shows "Default", "Hover", "Focus", "Pressed" and "Disabled"
      And the button's caption names "color.primary" and "color.on-primary"
      And there is one alert, for "color.danger"

    @unit @F.2
    Scenario: opens-with-the-set-in-use
      Given colour tokens "color.primary", "color.on-primary", "color.background", "color.foreground", "color.border" and "color.success"
      When the components are drawn
      Then the first figure is "In use", before "Button", with a half per theme
      And it holds switches, a field, status badges and an alert in "color.success"

    @unit @F.2
    Scenario: keeps-the-page-s-styles-out-of-the-person-s-own-component
      Given a specimen "design/components/quote.html"
      When the components are drawn
      Then each theme's half holds it in an open shadow root that links "../css/index.css"

    @unit @F.2
    Scenario: sets-the-titles-in-the-display-face
      Given a body face "font.body" and a display face "font.display"
      When the components are drawn
      Then the screen and card titles are set in "var(--font-display)" and the rest in "var(--font-body)"

    @unit @F.2
    Scenario: says-which-role-stands-in
      Given colour tokens with no border colour
      When the components are drawn
      Then the section says "No border colour: a mix of the text and the ground stands in. Add color.border to set it."

    @unit @F.2
    Scenario: draws-each-component-in-every-theme-side-by-side
      Given a main theme "light" and an extra theme "dark"
      When the components are drawn
      Then each component holds two halves, "light" then "dark", each with its "data-theme"

    @integration @F.2
    Scenario: shows-the-person-s-own-component-specimens
      Given a project with "design/components/badge.html" holding a badge and a script
      When the board is written
      Then the kit page's components section shows the badge under "badge" in each theme, without the script
      And the project checks with "design/components/badge.html" skipped as a component specimen

  Rule: Notes for the agent sit beside each part

    @unit @F.2
    Scenario: each-part-of-the-kit-page-has-a-note-box-that-knows-its-tokens
      Given colour tokens "color.primary", "color.on-primary", "color.background", "color.foreground", "color.border" and "color.danger"
      When the components are drawn
      Then the button has a closed "Note for Claude" box for the part "button" naming "color.primary" and "color.on-primary"

    @integration @F.2
    Scenario: a-saved-kit-notes-file-is-checked-and-counted
      Given a project with "design/feedback/inbox/kit-20261205-162007.json" holding one note on "button"
      When the project is checked
      Then the file is read as "feedback-inbox" with no problem
      And "feedback-inbox-empty" reports it has 1 review note

    @integration @F.2
    Scenario: a-feedback-record-can-point-at-a-part-of-the-kit
      Given a feedback record with the target "{ kit: button }" and status "changed"
      When the project is checked
      Then there is no problem and no "feedback-target-found" finding for it

  Rule: Sliders change only tokens that hold a value

    @unit @F.2
    Scenario: each-token-gets-the-control-its-tier-allows
      Given "color.teal.600" with a value, "color.primary" pointing at it and "color.button-fill" pointing at "color.primary"
      When the tune panel lists the colour tokens
      Then "color.teal.600" is a reference token with lightness, chroma and hue sliders
      And "color.primary" is a semantic token and "color.button-fill" a component token, each with a pick and no slider

    @unit @F.2
    Scenario: a-pick-cannot-make-a-cycle
      Given "color.focus" pointing at "color.link"
      When the pick for "color.link" is listed
      Then it lists the other colour tokens except "color.link" and "color.focus"

    @unit @F.2
    Scenario: a-move-changes-every-token-that-points-at-it
      Given "color.primary" and "color.focus" both reaching "color.teal.600"
      When the hue of "color.teal.600" moves
      Then the custom properties of "color.teal.600", "color.primary" and "color.focus" all change on the root

    @unit @F.2
    Scenario: scale-moves-a-whole-dimension-group
      Given space tokens of 0.25rem, 0.5rem and 1rem
      When the space group's Scale is set to 2
      Then they become 0.5rem, 1rem and 2rem

  Rule: Colours are listed by role pair

    @unit @F.2
    Scenario: pairs-each-role-with-its-on-colour-and-the-ground-with-the-text
      Given "color.background", "color.foreground", "color.primary", "color.on-primary" and "color.teal.600"
      When the colour group is listed
      Then it starts with the pairs "background" (with "color.foreground") and "primary" (with "color.on-primary")
      And "color.teal.600" is listed after them, under "Other colours"

  Rule: Saving writes the tokens and the CSS into the project

    @unit @F.2
    Scenario: saved-changes-become-whole-token-files-their-css-and-a-note
      Given the hue of "color.teal.600" moved and "space.4" scaled, saved at 14:05 on 2026-12-05
      When the files to save are worked out
      Then they are "tokens/color.json" and "tokens/space.json" with only those values changed, the projected files under "css/", and "work/tune-2026-12-05-1405/tune.md"
      And "tune.md" lists both changes with their old and new values

    @integration @F.2
    Scenario: the-saved-css-is-what-the-project-tool-writes
      Given a project whose "color.teal.600" hue was moved and saved
      When the project is checked
      Then there is no "generated-files-current" finding for "design/css/"

    @unit @F.2
    Scenario: a-change-in-an-extra-theme-is-saved-as-that-theme-s-override
      Given the dark theme is chosen and "color.background" moved
      When the files to save are worked out
      Then they hold "tokens/themes/dark/color.json" with the new value and not "tokens/color.json"

  Rule: Contrast is shown live and never blocks

    @system @F.2
    Scenario: a-failing-move-is-counted-and-can-still-be-saved
      Given the tune page of a project whose foreground passes on its background
      When the foreground's lightness moves close to the background's
      Then the panel says how many elements are below the contrast floor and names each with its ratio
      And "Save" is still enabled

    @system @F.2
    Scenario: the-panel-s-own-controls-never-hide-a-failure-on-the-page
      Given the tune page of a project whose border is too faint for a field's edge
      When every group in the panel is opened
      Then the panel still counts the page's field edges below the contrast floor

  Rule: The panel finds tokens and follows the person to their pages

    @system @F.2
    Scenario: search-shows-only-the-tokens-that-match
      Given the tune page of a project with colour and space tokens
      When "fore" is typed into "Find a token"
      Then only the row "color.foreground" is shown

    @system @F.2
    Scenario: a-move-carries-over-to-a-saved-page-s-copy
      Given the tune page of a project with a saved page "home"
      When the foreground's lightness moves and "Preview on: Home" is followed
      Then the page copy opens with the moved value on its root and "Save" enabled

    @system @F.2
    Scenario: a-move-repaints-the-components-in-every-theme
      Given the brand kit page of a project with "color.primary" and a dark theme
      When the hue of the reference colour "color.primary" points at moves
      Then the primary button's fill changes in the light and the dark panel

    @system @F.2
    Scenario: notes-are-counted-and-saved-from-the-panel
      Given the brand kit page of a project
      When a note is written in the button's "Note for Claude" box
      Then the panel shows "1 note" and "Save notes" is enabled

    @system @F.2
    Scenario: a-token-named-under-a-component-opens-its-control-in-the-panel
      Given the brand kit page of a project
      When "color.foreground" is pressed under the button
      Then its row in the panel is shown and its first control has focus

    @system @F.2
    Scenario: themes-are-picked-as-cards-painted-in-their-own-colours
      Given the brand kit page of a project with a dark theme
      When the "dark" theme card is picked
      Then the page's root has data-theme "dark" and the dark card's preview has the dark theme's ground

    @system @F.2
    Scenario: the-panel-counts-the-moves-not-yet-saved
      Given the brand kit page of a project
      When the foreground's lightness moves
      Then the panel's action bar says "1 change"

    @system @F.2
    Scenario: a-colour-s-tracks-show-what-each-slider-changes
      Given the brand kit page of a project
      When the colour "color.foreground"'s hue is typed as 30
      Then its Lightness track runs from black to white at hue 30
      And its Hue slider sits at 30 and the action bar says "1 change"

    @system @F.2
    Scenario: an-undone-move-can-be-redone
      Given the brand kit page of a project
      When the foreground's lightness moves and the move is undone
      Then Redo puts the move back and the action bar says "1 change"

