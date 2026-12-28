Feature: Draw every picture while looking at it
  Claude draws a picture (a hero, a section header, a blog post image, a frame, a slide), renders it at each size
  it will be shown with the plugin's look step, looks, and revises until a stranger could name it and every
  element holds the chosen style. The look step is a script and is tested for real; the skills' loop and the
  pictures guidance are checked as text, and whether a picture reads is the owner's read of samples. Swash's own.

  @integration @M.5
  Scenario: renders-a-picture-at-the-sizes-it-is-shown
    Given an SVG picture and the sizes it will be shown, such as a hero at 1440 and 390 wide and a thumbnail
    When Claude runs the look step
    Then one PNG shows the picture at each size side by side, each labeled with its size, drawn by the browser already installed, and the step prints the PNG's path; the picture file is unchanged

  @integration @M.5
  Scenario: says-when-no-browser-can-draw-the-picture
    Given a machine with no Chrome or Edge in a usual place and none named
    When Claude runs the look step
    Then it stops with a message that names what to install or how to name a browser, and writes no PNG

  @integration @M.5
  Scenario: says-when-a-picture-does-not-parse
    Given an SVG file that is empty or not well formed
    When Claude runs the look step
    Then it stops with a message naming the file and the problem, rather than a blank render

  @acceptance @M.5
  Scenario: draws-a-hero-picture-while-looking
    Given a landing page whose hero needs an illustration in the chosen aesthetic
    When Claude makes the picture
    Then it renders it at desktop and phone hero sizes, looks, and revises until a stranger could name it and every element is in the aesthetic, and its final message gives the rounds taken and anything that still doesn't read

  @acceptance @M.5
  Scenario: builds-a-rich-picture-by-a-method
    Given a picture with texture, such as an impressionist night sky for a blog post header
    When Claude makes it
    Then it writes a short generator that lays strokes by a rule, looks at the render, adjusts the rule, keeps the generator beside the picture, and leaves no element flat that the style would paint

  @acceptance @M.5
  Scenario: draws-a-set-of-section-headers-that-hold-together
    Given four section headers for one page, each with its own subject
    When Claude makes them
    Then they share one style rule or generator, each carries its own subject, and they are looked at side by side before any is kept

  @acceptance @M.5
  Scenario: keeps-a-heavy-picture-off-the-page
    Given a generated picture far heavier than the page's budget for an inline image
    When it goes into a web page
    Then the page uses a rendered image at the sizes it is shown, the SVG and its generator stay in the design folder, and the final message says so

  @acceptance @M.5
  Scenario: draws-an-information-picture-from-the-readers-question
    Given a flowchart of what happens when a subscription payment fails
    When Claude makes it
    Then it first writes the reader's question and the sentence they should be able to say, checks by script that no label or arrow collides, and a fresh reader shown the picture alone says that sentence

  @acceptance @M.5
  Scenario: keeps-a-mascot-the-same-character-across-poses
    Given a mascot needed waving, pointing and sleeping
    When Claude draws the poses
    Then they come from one character definition and are looked at side by side before any is kept

  @acceptance @M.5
  Scenario: offers-something-it-draws-well-when-it-declines
    Given a request to draw a business's founder for its About page
    When Claude declines to invent a likeness and asks for a photo
    Then the alternative it offers and makes is one it draws well, such as a monogram or the product, not hands or a body

  @integration @M.5
  Scenario: points-every-picture-making-skill-to-the-look-step
    Given the plugin's skills that make a picture
    When their picture steps are read
    Then each runs the look step and asks what a stranger would call the picture, and the guidance itself lives once, in the pictures entry

  @integration @M.5
  Scenario: the-pictures-entry-carries-the-method
    Given the pictures entry in the knowledge library
    When it is read
    Then it says how to run the look step, how a rich picture is built by a generator, the plan for an information picture and why such pictures work or fail, and what to offer instead of a likeness
