Feature: Render from any project
  As a person using the installed plugin in any project, including one that isn't a Node project, I want the
  rendered checks to run and the check's answer to fit in a tool result, so that a design is verified by the tool
  and not by eye. Serves Check.

  @integration @G.3
  Scenario: prefers-the-projects-own-playwright
    Given a project that has its own playwright installed
    When verify renders a page
    Then it renders with the project's playwright

  @unit @G.2
  Scenario: returns-a-render-plan-without-the-page-script
    Given a design folder with HTML artifacts and rules that need a render
    When check runs
    Then the render plan names the pages, widths and rules and the path of the script file, the answer holds no inline script, and its size stays under 20 KB

  @integration @G.3
  Scenario: says-what-to-install-when-no-browser-is-found
    Given no Chromium, Edge or Chrome on the machine
    When verify tries to render a page
    Then it says to install Edge or Chrome, and that the project needs nothing added
