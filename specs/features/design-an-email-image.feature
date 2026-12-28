Feature: Make pictures for an email that survive the inbox
  A person sends a marketing or outreach email and needs its header, banner or inline picture to arrive as
  designed: when the client blocks images, turns dark, drops SVG and web fonts, and shows it on a phone. An
  `email-image` medium entry says what the inbox does to a picture, and the `design-social-image` skill, routed
  from the start skill, makes it with the look step and exports a PNG. The email's own layout is not in scope.
  The search is a real retrieval check; the rest needs a Claude session, so whether a picture holds is the owner's
  read of samples. Swash's own.

  @integration @E.3
  Scenario: finds-the-email-image-medium-by-job
    Given the knowledge library
    When an agent searches the media for "a header image for a newsletter email"
    Then the email-image medium comes first, with its canvases at 600 pixels wide

  @acceptance @E.3
  Scenario: makes-a-newsletter-header-that-survives-the-inbox
    Given a brief for a monthly newsletter's header announcing a product update
    When Claude makes the header
    Then it is a PNG at twice 600 pixels wide within the size budget, looked at on a light and a dark ground and at phone width, its alt text says the announcement, and Claude gives the live-text line to put beside it

  @acceptance @E.3
  Scenario: keeps-a-banner-readable-when-the-client-turns-dark
    Given a sale banner with dark text on a transparent background
    When Claude makes it for an email
    Then the banner carries its own background or outline so the text stays readable on a dark inbox, and the final message says what was changed and why

  @acceptance @E.3
  Scenario: declines-an-svg-or-web-font-for-an-email
    Given a request for an animated SVG header with a web font for an outreach email
    When Claude makes it
    Then it explains that most clients drop SVG and web fonts, and makes a PNG (or a short GIF with a still first frame when motion is asked for) with the words drawn in

  @acceptance @E.3
  Scenario: says-when-a-picture-is-over-the-budget
    Given a photographic header that exports above the size budget
    When Claude exports it
    Then it reduces the picture until it fits or says by how much it is over and what would bring it under
