Feature: Design an explainer image with the plugin's skill
  A person asks for a standalone image that explains something. The design-explainer skill, linked from the start
  skill, plans the form that fits the question, writes one self-contained page holding an SVG per canvas of the
  explainer-image medium, checks it in a browser and exports each canvas as a PNG and an SVG. The skill needs a
  Claude session, so the result is checked on the committed output of two real runs, as the stages are in
  design-in-stages.feature. The figure rules themselves are in check-a-figure.feature. Swash's own
  (build-an-explainer-image).

  @integration @E.5
  Scenario: builds-an-explainer-image-true-to-its-data
    Given the committed output of one real design-explainer run for an infographic from a data set
    When it is checked
    And it is exported
    Then every key entry matches a mark, no labels collide, each plotted value matches the data, and a PNG and an SVG are exported

  @integration @E.5
  Scenario: builds-an-explainer-diagram-whose-key-and-connectors-are-true
    Given the committed output of one real design-explainer run for a system diagram
    When it is checked
    And it is exported
    Then every key entry matches a mark, no label collides, no connector crosses a box, and a PNG and an SVG are exported at each canvas
