Feature: Render and verify
  As anyone building with an agent, I want the rules only a rendered page can show, such as faint or tiny text,
  low contrast, small targets and long lines, measured in a real browser and joined with the source checks,
  so that a page is called clean only when it truly passed. Serves Check.
  From Prism's render-and-verify.feature at e84c223.

  Rule: check plans a render

    @integration @G.3
    Scenario: plans-a-render-for-an-html-page
      Given a project with "index.html" and the shipped rules
      When the project is checked
      Then the verdict is "incomplete" with a render plan
      And the plan lists the page "index.html" at the widths 390, 768 and 1440 with a run expression naming it
      And the plan holds no absolute path

    @integration @G.3
    Scenario: plans-a-page-at-the-project-medium-widths
      Given an app project with "settings.html"
      When the project is checked
      Then the plan lists "settings.html" at 390, 834 and 1280

    @integration @G.3
    Scenario: plans-an-artifact-at-its-medium-s-widths
      Given a project with an artifact "design/work/talk" whose medium is "deck"
      When the project is checked
      Then the plan lists the page "design/work/talk/index.html" at the deck canvases' widths

    @integration @G.3
    Scenario: plans-a-local-url-and-refuses-any-other
      Given a project with the shipped rules
      When it is checked with the page "http://localhost:5173/settings"
      Then the plan lists that URL as a page
      When it is checked with the page "https://example.com/"
      Then the check fails with an error saying it is not a local address

    @integration @G.3
    Scenario: gives-a-new-plan-id-when-the-page-changes
      Given a project with "index.html" and the shipped rules
      When the project is checked, "index.html" is changed, and it is checked again
      Then the page's plan id differs between the two plans

    @unit @G.4
    Scenario: says-when-no-page-was-rendered
      Given a check with no HTML files and no pages given
      When verify runs
      Then the result says no page was rendered and how to pass one, and does not report clean

  Rule: The rendered detectors judge a snapshot

    @unit @G.3
    Scenario: finds-text-below-the-minimum-size
      Given a snapshot with a paragraph at 11px and a "sup" at 9px
      When the detectors run
      Then there is one "text-size-relative" finding, on the paragraph, observing "11px (0.6875rem)"

    @unit @G.3
    Scenario: finds-low-contrast-text-and-judges-large-text-by-the-lower-minimum
      Given a snapshot with grey body text at a ratio of about 3.5 and a large bold heading in the same grey
      When the detectors run
      Then there is one "text-contrast-minimum" finding, on the body text

    @unit @G.3
    Scenario: lists-text-it-cannot-measure-as-unverified
      Given a snapshot with white text over a background image, grey text inside a translucent panel, and dark text on an opaque card inside a section with a background image
      When the detectors run
      Then the first two are listed as unverified for "text-contrast-minimum" with their reasons, and none is a finding

    @unit @G.3
    Scenario: finds-a-small-target-but-not-a-link-in-a-sentence-or-a-well-spaced-one
      Given a snapshot with an icon button smaller than the minimum next to another button, a link inside a sentence, and a small button with clear space around it
      When the detectors run
      Then there is one "touch-target-minimum" finding, on the crowded icon button

    @unit @G.3
    Scenario: finds-a-line-longer-than-the-maximum
      Given a wrapping paragraph wide enough for about 110 characters a line, one for about 65, and a single short line in a wide box
      When the detectors run
      Then there is one "line-length-maximum" finding, on the wide paragraph

    @unit @G.3
    Scenario: finds-a-text-input-whose-edge-cannot-be-seen
      Given a snapshot with an input bordered in a very light grey on white and one bordered in dark grey
      When the detectors run
      Then there is one "non-text-contrast-minimum" finding, on the light input

  Rule: verify joins the evidence with the static check

    @integration @G.3
    Scenario: turns-incomplete-into-clean-when-every-page-and-width-is-rendered-clean
      Given a project with "index.html" and the shipped rules, and a stylesheet with no findings
      When it is verified and every planned width renders clean
      Then the verdict is "clean" with no render plan
      And coverage lists "index.html" as rendered at 390, 768 and 1440 with nothing missing

    @integration @G.3
    Scenario: merges-one-element-s-findings-across-widths
      Given a project with "index.html" and the shipped rules
      When it is verified with evidence where the same paragraph fails "text-contrast-minimum" at 390 and 768
      Then there is one finding for that paragraph with the widths 390 and 768

    @integration @G.3
    Scenario: stays-incomplete-while-a-width-is-missing
      Given a project with "index.html" and the shipped rules
      When it is verified with evidence for 390 and 768 only
      Then the verdict is "incomplete" with a render plan
      And coverage lists 1440 as missing for "index.html"

    @integration @G.3
    Scenario: stays-incomplete-while-an-element-needs-a-person
      Given a project with "index.html" and the shipped rules
      When it is verified with evidence for every width that lists one element as unverified for "text-contrast-minimum"
      Then the verdict is "incomplete"
      And coverage lists "text-contrast-minimum" as needing a person

    @integration @G.3
    Scenario: refuses-evidence-from-a-changed-page
      Given a project with "index.html" and the shipped rules
      When "index.html" changes after the plan and the old evidence is passed to verify where no browser can start
      Then verify fails with an error saying the page changed since its render plan

    @integration @G.3
    Scenario: keeps-at-most-20-findings-per-rule-per-page-and-counts-the-rest
      Given a project with "index.html" and the shipped rules
      When it is verified with evidence holding 25 different elements failing "text-size-relative"
      Then 20 findings are kept for that rule and coverage counts 5 omitted

    @integration @G.3
    Scenario: evidence-from-elsewhere-is-never-clean
      Given a page and no browser that can start
      When it is verified with evidence for every planned width that says nothing was found
      Then the result is "incomplete" and says Swash did not render the page

    @integration @G.3
    Scenario: keeps-a-failed-render-an-error-despite-evidence
      Given a page and a browser that starts but cannot open it
      When it is verified with evidence for every planned width that says nothing was found
      Then verify fails with the render's own error

  Rule: The script runs in a real browser

    @system @G.3
    Scenario: measures-a-page-in-a-browser
      Given the built detector script and a page with faint body text and a crowded small button
      When the script runs in a browser at each planned width
      Then the evidence holds a "text-contrast-minimum" finding and a "touch-target-minimum" finding

    @system @G.3
    Scenario: verify-renders-through-playwright
      Given a project with "index.html" holding faint body text, and Playwright in its node_modules
      When the built local server's verify runs in it
      Then it prints the contrast finding with its widths

    @integration @G.3
    Scenario: renders-a-page-served-by-a-dev-server
      Given a page served at a local dev-server address
      When verify is called with that address as a page
      Then it renders the served page and returns its rendered findings

    @integration @G.3
    Scenario: made-up-evidence-cannot-make-a-page-clean
      Given a page with text too pale to read, and a browser that can start
      When it is verified with evidence that says nothing was found
      Then the page is rendered and the pale text is a finding

    @system @G.3
    Scenario: svg-words-are-judged-by-their-paint
      Given an SVG with pale words on a dark band, and dark words on the same band
      When the page is checked
      Then only the dark words are a contrast finding

    @system @G.3
    Scenario: svg-words-over-a-gradient-are-not-judged
      Given an SVG with words over a gradient
      When the page is checked
      Then the words are not judged, with the reason, and are not a finding

  Rule: A fixed canvas is held at its exact size and must contain its content

    @integration @G.5
    Scenario: renders-a-fixed-canvas-and-reports-spill
      Given a deck page at 1920 by 1080 whose last slide's text runs past the bottom
      When it is verified
      Then the render plan holds the canvas 1920 by 1080 and fits-the-canvas names that slide

    @integration @G.5
    Scenario: reports-nothing-when-the-slides-fit
      Given a deck page at 1920 by 1080 whose slides all fit
      When it is verified
      Then fits-the-canvas finds nothing

    @integration @G.5
    Scenario: reports-a-fixed-canvas-page-that-scrolls
      Given a social image page whose content is taller than its square canvas
      When it is verified
      Then fits-the-canvas reports the page and every canvas of the image is rendered at its own height

    @integration @E.6
    Scenario: holds-a-talk-deck-to-its-text-floor
      Given a deck page marked as a talk with a small source line, and the same page marked as read alone
      When each is verified
      Then talk-text-minimum names the source line of the talk and finds nothing in the deck read alone

    @integration @E.3
    Scenario: holds-a-social-image-headline-to-its-thumbnail-floor
      Given a social image page marked as glanced at, with a headline that is large on the canvas but small once the image is shrunk to a thumbnail, the same page with a larger headline, and the small one on a page not marked as glanced at
      When each is verified
      Then thumbnail-text-minimum names the small headline and finds nothing on the other two
