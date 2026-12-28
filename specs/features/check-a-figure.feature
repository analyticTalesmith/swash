Feature: Check a figure
  A figure drawn as SVG says what it shows in marks the browser can measure. When its marks, keys, labels and
  connectors are tagged as the design-explainer skill describes (a figure root, a data block, data and series ids),
  the render checks hold the figure to what the figures skill only describes: every key entry matches a mark, labels
  do not collide with each other, the marks or the edge, a connector does not cross a box it is not joined to, and
  the plotted values match the data the figure was given. A page without a tagged figure is not affected. Swash's
  own (build-an-explainer-image).

  Rule: A figure is checked against its own marks and data

    @integration @E.5
    Scenario: reports-a-key-entry-that-matches-no-mark
      Given a bar figure whose key names a series that no mark has and a mark series that no key names
      When it is verified
      Then figure-key-matches-marks names the key entry, the unkeyed series, the key whose look differs from its marks and the keys that look alike

    @integration @E.5
    Scenario: reports-labels-that-collide
      Given a bar figure whose value label sits on the next bar, whose title runs off the figure's edge, whose two labels overlap, a flow figure whose box holds a label too long for it, and a title block whose text runs across its border
      When it is verified
      Then figure-labels-clear names each of the five labels

    @integration @E.5
    Scenario: reports-a-connector-through-a-box
      Given a flow figure whose connector runs through a box it is not joined to
      When it is verified
      Then figure-connectors-clear names that connector

    @integration @E.5
    Scenario: reports-plotted-values-that-differ-from-the-data
      Given a bar figure whose second bar is drawn too short for its value, whose label says another number and whose data has a row with no mark, and a pictogram with too few marks
      When it is verified
      Then figure-values-match-data names the bar, the label, the row and the pictogram

    @integration @E.5
    Scenario: reports-nothing-for-a-sound-figure
      Given a bar figure, a flow figure and a pictogram whose keys, labels, connectors and values are all right
      When it is verified
      Then none of the four figure rules finds anything
