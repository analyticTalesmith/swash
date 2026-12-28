Feature: A DESIGN.md that points to the design system
  As a developer whose tools read a DESIGN.md, I want Swash to write one from my design system, so that Claude
  Code, Cursor, Gemini CLI and Google's own tools find the system without reading design/ first, and the file
  never disagrees with it. Serves Build on-system and Adopt. ADR 0017 sets the shape: design/ stays the one source
  of truth, and DESIGN.md is generated from it in Google's format (alpha), at the repo root, with the tokens in
  its front matter and short sections that link with @-references to the file holding the detail. The
  generated-files check keeps it current (its stale scenario is in check-generated-files.feature). Reading a
  hand-written DESIGN.md in is design-md-as-the-system.


    @integration @B.6
    Scenario: writes-a-design-md-that-points-to-the-system
      Given an accepted system with tokens, two component entries and brand notes
      When the project tool runs
      Then DESIGN.md at the repo root holds the tokens in Google's schema and its sections in Google's order
      And its Components section links to each component entry and to the component map

    # Google's linter is a dev dependency, used here only: never in the plugin. It tells us when the alpha format
    # moves (ADR 0017).
    @integration @B.6
    Scenario: passes-googles-design-md-linter
      Given a DESIGN.md the project tool wrote for the seedkeep fixture
      When Google's DESIGN.md linter checks it
      Then it reports no error and no warning


    @integration @B.6
    Scenario: leaves-a-hand-written-design-md-alone
      Given a repo whose own DESIGN.md has no generated header
      When the project tool runs
      Then DESIGN.md is unchanged, the other files are written, and the result says how to bring it into the system


    # Run by hand: it needs a plugin run, which is paid. It runs in the eval of
    # requests-reach-the-right-stage. The tests exclude @acceptance.
    @acceptance @E.4
    Scenario: writes-tailwind-tokens-without-a-brand-kit
      Given a repo with no design folder and the request "give me Tailwind tokens for #0e8f8f"
      When Claude follows the plugin's skills and the person accepts the proposal
      Then design/tokens, design/css and the Tailwind map exist
      And no direction, brand notes or guidelines page was written
