Feature: Check that exported components have entries
  Once a project documents its components in design/components/, an exported component with no entry is
  reported, so the documented system keeps up with the code.
  From Prism's adopt-project.feature at e84c223, its two check scenarios; the rest (sync) is the system
  module's.

  @integration @G.2
  Scenario: reports-an-exported-component-without-an-entry
    Given a project has a component entry and an undocumented exported component
    When the project is checked
    Then the undocumented component is reported at its export

  @integration @G.2
  Scenario: leaves-a-project-without-component-entries-alone
    Given a project has no component entries and an exported component
    When that project is checked
    Then there is no component-entry-present finding
