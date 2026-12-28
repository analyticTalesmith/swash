Feature: Typeset a publication for reading and print
  A person writing a specification, guide, manual, mini textbook or lesson gets a publication: a work read
  through, looked up in, studied and printed. The design-publication skill plans it from the reader's path and
  builds it as HTML with print CSS, or as LaTeX when a TeX engine is installed (never required). The export
  script prints it to a PDF at its trim and says how many pages it has; the figure step turns an SVG into a vector
  PDF for the LaTeX route, and the page step renders the PDF's pages to look at. The guidance itself (reading
  order, how the work opens, callouts with one job each, self-checks, print, the person's asks) is the
  publication medium's, judged by the owner on samples. Swash's own (E.8).

  @integration @E.8
  Scenario: prints-a-publication-to-pdf-at-its-trim
    Given an HTML publication whose print CSS sets a 6 × 9 in page
    When Claude runs the publication export
    Then a PDF is written beside it with every page at 6 × 9 in, the export prints the PDF's path and page count, and the HTML is unchanged

  @integration @E.8
  Scenario: typesets-with-latex-when-tex-is-installed
    Given a publication source in LaTeX and a TeX engine on the PATH
    When Claude runs the publication export
    Then the engine builds the PDF, including its index, and the export prints the PDF's path and page count

  @acceptance @E.8
  Scenario: plans-a-user-guide-from-the-readers-path
    Given a brief for a user guide to a command-line tool, for new users who will keep it by the keyboard
    When Claude plans it
    Then the plan opens with a crash course that gets the reader running, then the tasks in the order they meet them, then a reference part and an index, and names each callout it will use and its job

  @acceptance @E.8
  Scenario: closes-each-lesson-with-a-self-check-and-a-way-deeper
    Given a micro-course of five lessons on reading a financial statement
    When Claude makes the lessons
    Then each lesson carries one idea with a worked scenario, ends with a self-check whose answers are set apart, and a short "go deeper" list whose sources say why each is worth reading

  @acceptance @E.8
  Scenario: holds-the-callouts-apart-in-gray-print
    Given a manual with key idea, pitfall and runbook callouts
    When it is printed in black only
    Then a reader can tell each callout's kind by its label and shape without color, and body text passes the contrast floor in gray

  @integration @E.8
  Scenario: says-when-latex-is-asked-for-without-tex
    Given a publication source in LaTeX and no TeX engine on the PATH
    When Claude runs the publication export
    Then it stops with a message that names what to install, offers the HTML route, and writes no PDF

  @integration @E.8
  Scenario: reports-a-latex-build-that-fails
    Given a LaTeX source with an error
    When Claude runs the publication export
    Then it stops with the engine's first error and its line, and leaves no half-written PDF in place of the last good one

  @acceptance @E.8
  Scenario: offers-what-it-can-for-a-format-without-a-tool
    Given a request for an EPUB and no tool installed that writes one
    When Claude finishes the publication
    Then it says EPUB needs a tool the person doesn't have, names one, and delivers the PDF and the HTML

  @integration @E.8
  Scenario: imposes-a-booklet-on-the-latex-route
    Given a publication source in LaTeX and a TeX engine on the PATH
    When Claude runs the publication export asking for imposition
    Then a booklet PDF is written beside the PDF, its sheets landscape at twice the trim's width

  @integration @E.8
  Scenario: offers-imposition-on-the-latex-route-only
    Given an HTML publication whose print CSS sets a 6 × 9 in page
    When Claude runs the publication export asking for imposition
    Then it stops saying imposition is offered on the LaTeX route only, and writes no PDF

  @acceptance @E.8 @M.5
  Scenario: opens-a-spec-straight-into-its-content
    Given a request for a technical specification that engineers will read on screen
    When Claude plans and builds it
    Then it opens with a title block and a short lede, with no cover page, and the plan says why

  @acceptance @E.8 @M.5
  Scenario: gives-a-handout-designed-front-matter
    Given a request for a short course to hand out as a printed PDF
    When Claude plans and builds it
    Then it has a title page and section openers, each opening graphic has a stated job, and the plan says why

  @acceptance @E.3 @M.7
  Scenario: adds-a-cover-in-the-style-the-person-names
    Given a document Claude made that opens straight into its content
    When the person asks for a full-bleed illustrated cover in a style they name
    Then Claude adds it in that style within the work's system, keeps the floors, and changes nothing else

  @acceptance @E.8 @M.7
  Scenario: makes-a-printer-friendly-black-and-white-version
    Given a multi-page document with color callouts and a dark cover
    When the person asks for a printer-friendly black-and-white version
    Then every callout and chart still reads in black only, no meaning rests on color, and large solid fills are gone

  @integration @E.8
  Scenario: turns-an-svg-figure-into-a-pdf-for-a-latex-build
    Given an SVG figure and a browser on the machine
    When the figure step runs
    Then a vector PDF of the figure is written beside it with the same size and text

  @integration @E.8
  Scenario: names-a-wrapped-tex-error-and-its-line
    Given a TeX build whose engine wraps its first error's file and line across two lines
    When the publication export runs
    Then it reports that error and its line, and leaves the last good PDF in place

  @integration @E.8
  Scenario: renders-a-publications-pages-to-look-at
    Given an exported publication PDF and a page renderer on the machine
    When the page step runs
    Then it writes one PNG per page and a row of thumbnails, and prints their paths

  @integration @E.8
  Scenario: says-what-to-install-when-no-page-renderer-is-found
    Given an exported publication PDF and no page renderer on the machine
    When the page step runs
    Then it names what to install and exits without writing anything
