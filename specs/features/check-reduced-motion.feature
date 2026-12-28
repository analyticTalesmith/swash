Feature: Check reduced motion
  Motion that moves things needs a reduced-motion version.
  From Prism's check-reduced-motion.feature at e84c223.

  @integration @G.2
  Scenario Outline: checks-moving-declarations-and-their-guards
    Given the file "<file>" holding <source>
    When reduced motion is checked
    Then the motion finding is "<observed>"

    Examples:
      | file | source | observed |
      | site.css | .a { animation: slide 1s; } | animation: slide 1s |
      | site.css | .a { animation-name: slide; } | animation-name: slide |
      | site.css | .a { transition: transform 1s; } | transition: transform 1s |
      | site.css | .a { transition-property: width; } | transition-property: width |
      | site.css | .a { scroll-behavior: smooth; } | scroll-behavior: smooth |
      | site.css | .a { animation: slide 1s; } @media (prefers-reduced-motion: reduce) {} | none |
      | site.css | @media (prefers-reduced-motion: no-preference) { .a { animation: slide 1s; } } | none |
      | site.css | .a { transition: color 1s; } | none |
      | index.html | <style>.a { animation: slide 1s; }</style> | animation: slide 1s |
      | index.html | <p style="transition: width 1s">Hi</p> | transition: width 1s |
