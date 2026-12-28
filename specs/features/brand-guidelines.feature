Feature: Brand guidelines
  As a user who has accepted a brand kit, I want the brand kit page to read as the guidelines document a studio
  would hand over, on screen and as a PDF, made the same way every time, so that I can show it to the people who
  sign the brand off. Serves Review and revise, Document UI and UX and Start a system.
  The board tool's brand kit page (`design/board/kit.html`) holds the guidelines: nine sections in a fixed order,
  each filled from the kit (tokens, brief, logo) or from the brand notes (`design/brand/guidelines.md`), or marked
  as missing with the stage that fills it. The full-flow kit of 2026-12-14 (a trimmed copy in
  `packages/surfaces/test/fixtures/seedkeep`) is the fixture.

  Rule: The brand kit page is the guidelines document

    @integration @F.5
    Scenario: writes-the-guidelines-from-the-accepted-kit
      Given a design folder with tokens, a brief naming web and a social image, a logo and brand notes
      When the board tool runs
      Then the brand kit page has the nine sections in order, each filled from the kit
      And each colour pair it shows has its contrast beside it

    @integration @F.5
    Scenario: marks-a-missing-section-instead-of-inventing-it
      Given a design folder with tokens and a brief but no logo and no brand notes
      When the board tool runs
      Then the logo and voice sections say what is missing and which stage fills them
      And no logo or voice line is made up

    @integration @F.5
    Scenario: refuses-brand-notes-it-cannot-read
      Given brand notes whose front matter does not match the format
      When the board tool runs
      Then it reports the file and the field, and writes the page without those notes

    @integration @F.5
    Scenario: renders-the-guidelines-in-the-kits-type-and-colours
      Given a design folder with tokens, a logo, brand notes naming font files, and the font files
      When the board tool runs
      Then the document is set on the kit's ground in its text colour, with its headings in the display face and its body in the text face
      And the notes' font files are loaded from the design folder
      And the cover shows the logo once, with no second plain-text name

    @integration @F.5
    Scenario: sets-the-cover-on-a-ground-the-logo-rules-allow
      Given brand notes whose logo rules do not allow the logo on the action colour
      When the board tool runs
      Then the cover is set on the first colour the rules allow, and the logo is not shown on the action colour anywhere

    @integration @F.5
    Scenario: shows-the-kits-pictures-and-marks-the-missing-ones
      Given a design folder with brand notes naming two pictures, one with a file, and a further picture file in design/brand
      When the board tool runs
      Then the pictures section shows each picture file, and a labelled placeholder frame for the one with no file

    @integration @F.5
    Scenario: says-which-fonts-are-missing-and-what-stands-in
      Given a design folder whose font tokens name faces that no font file loads
      When the board tool runs
      Then the type section and what is still to do name each missing face and the face that stands in

    @integration @F.5
    Scenario: renders-inline-markdown-in-entry-text
      Given component entries and brand notes with inline code, emphasis and a link
      When the board tool runs
      Then they show as formatted text, and any other markup in them is escaped

    @integration @F.5
    Scenario: leaves-out-a-font-it-cannot-use-and-says-so
      Given brand notes naming a font whose name would break out of a style rule and a font file that is not in the design folder
      When the board tool runs
      Then neither is written as a font rule, and each is reported by its field and listed under what is still to do

    @integration @F.5
    Scenario: shows-each-colour-once
      Given a design folder with tokens, a brief naming web and a social image, a logo and brand notes
      When the board tool runs
      Then the colour section shows one swatch for each colour that is not a text partner, with its name, role and hex value
      And the token path, variable and raw value of a colour appear only in a collapsed detail
      And each text pair that meets the contrast floor is shown with its contrast beside its colour

    @integration @F.5
    Scenario: names-the-pairs-below-the-floor-as-pairs-not-to-use
      Given a design folder with tokens, a brief naming web and a social image, a logo and brand notes
      When the board tool runs
      Then the colour section lists each colour that is below the contrast floor as text on the ground, as not for text

    @integration @F.5
    Scenario: shows-the-kits-own-components-and-no-stock-content
      Given a design folder with tokens, a brief naming web and a social image, a logo, brand notes and component entries
      When the board tool runs
      Then the components section has a card for each component entry, with what it is for, its variants and states
      And each card without a drawing says so and which stage draws it
      And none of the standard sample content is outside the collapsed tuning specimens

  Rule: The guidelines print one section to a page and read well

    @system @F.5
    Scenario: reads-the-labels-on-the-logo-tiles
      Given the brand kit page for the full-flow kit
      Then each label on a logo tile reads against its tile at the contrast floor


    @system @F.5
    Scenario: prints-one-section-per-page
      Given the brand kit page for the full-flow kit
      When it is printed to PDF
      Then each section starts a new page, and no page is mostly blank on screen
