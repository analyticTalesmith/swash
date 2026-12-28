Feature: Themes
  A developer chooses one main theme for the brand and opts into extra themes, such as dark, each designed as
  its own palette in design/tokens/themes/<name>/. Every theme only changes tokens the main theme has.
  From Prism's themes.feature at e84c223, the scenario about validating themes; projecting, checking and showing
  themes come with the system, checks and surfaces modules.

  @integration @H.1
  Scenario Outline: refuses-a-theme-that-breaks-a-rule
    Given a project whose main theme is light, with <case>
    When the design folder is validated
    Then the problem at <field> says <message>

    Examples:
      | case                                                                   | field         | message                                                                                   |
      | a dark theme setting "color.brand", which the main theme does not have | color.brand   | "is not in the main theme; a theme can only change tokens the main theme has"             |
      | a dark theme setting "color.primary" to a dimension                    | color.primary | "is a dimension here but a color in the main theme"                                       |
      | a theme folder named "light"                                           | (folder)      | "is the main theme (swash.json theme is \"light\"); its values belong in design/tokens/"  |
      | a theme folder named "Dark"                                            | (folder)      | "is not a valid theme name; use lower case letters, digits and -, starting with a letter" |
      | a token file directly in "design/tokens/themes/"                       | (file)        | "must be inside a theme folder, such as themes/dark/"                                     |
