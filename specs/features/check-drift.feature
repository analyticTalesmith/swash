Feature: Check drift between code and design
  As a developer keeping a design system true, I want one check run to list where the code names a token that no longer
  exists or a component entry points at code that is gone, so that the code and design/ never drift apart unnoticed.
  Serves Stay in sync.
  From Prism's check-drift.feature at e84c223.

  Rule: A token variable the code names must exist

    Background:
      Given a project with colour tokens "color.primary" and "color.ink" and space token "space.row"

    @integration @G.2
    Scenario Outline: reports-a-token-variable-no-token-gives
      Given the file "<file>" holding <source>
      When the project is checked
      Then there is one finding for "token-variable-known" at "<observed>" on its line and column, with no fix
      And its message is "is not a token variable; nearest: color.ink (--color-ink), color.primary (--color-primary)"

      Examples:
        | file         | source                                                           | observed                     |
        | site.css     | .a { color: var(--color-brand); }                                | var(--color-brand)           |
        | site.css     | .a { color: var(--x, var(--color-brand)); }                      | var(--color-brand)           |
        | index.html   | <p style="color: var(--color-brand)">Hi</p>                      | var(--color-brand)           |
        | src/Card.tsx | export const A = () => <p style={{ color: 'var(--color-brand)' }} />; | var(--color-brand)      |

    @integration @G.2
    Scenario: leaves-known-and-unrelated-variables-alone
      Given the file "site.css" holding .a { color: var(--color-primary); padding: var(--space-row); width: var(--sidebar-width); }
      When the project is checked
      Then there is no "token-variable-known" finding

    @integration @G.2
    Scenario: reads-the-namespace-from-swash-json
      Given the org prefix "acme"
      And the file "site.css" holding .a { color: var(--acme-color-brand); background: var(--color-brand); }
      When the project is checked
      Then there is one finding for "token-variable-known", at "var(--acme-color-brand)"

  Rule: A component entry's code must exist

    @integration @G.2
    Scenario: reports-a-code-file-that-does-not-exist
      Given a component entry "switch" whose code is "src/ui/switch.tsx", and no such file
      When the project is checked
      Then there is a "component-code-present" finding at the line of "code" in "design/components/switch.md" saying "src/ui/switch.tsx does not exist"

    @integration @G.2
    Scenario: reports-a-missing-export
      Given a component entry "switch" whose code is "src/ui/switch.tsx" and export is "Switch"
      And the file "src/ui/switch.tsx" holding export function Toggle() { return null; }
      When the project is checked
      Then there is a "component-code-present" finding at the line of "export" in "design/components/switch.md" saying "src/ui/switch.tsx has no export named Switch"

    @integration @G.2
    Scenario Outline: finds-the-export-however-it-is-written
      Given a component entry "switch" whose code is "src/ui/switch.tsx" and export is "Switch"
      And the file "src/ui/switch.tsx" holding <source>
      When the project is checked
      Then there is no "component-code-present" finding

      Examples:
        | source                                                      |
        | export function Switch() { return null; }                   |
        | export const Switch = () => null;                           |
        | const Base = () => null; export { Base as Switch };         |
        | export default function Switch() { return null; }           |
        | export class Switch {}                                      |
        | export * from './base';                                     |

    @integration @G.2
    Scenario: checks-only-that-a-file-of-another-kind-exists
      Given a component entry "switch" whose code is "src/ui/Switch.vue" and export is "Switch"
      And the file "src/ui/Switch.vue" holding <template><button /></template>
      When the project is checked
      Then there is no "component-code-present" finding
