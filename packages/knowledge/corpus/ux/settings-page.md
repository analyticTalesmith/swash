---
id: settings-page
name: Settings Page
summary: A settings/preferences view with many independently-editable fields.
scope: component
appliesTo:
  - settings
  - preferences
  - account
  - profile
  - configuration
  - current value
  - preview
requirements:
  - id: destructive-quarantine
    rule: Destructive controls live in their own visually marked zone at the bottom of the page (red border, clear label + icon), never interleaved with normal settings. High-value deletes require typing the target's name to confirm; the delete button stays disabled until the typed text matches exactly.
    when: Any settings page with at least one irreversible or high-blast-radius destructive action (account deletion, workspace deletion, API key revocation affecting production).
  - id: blast-radius-save-model
    rule: "Match the save model to blast radius, not field type: a toggle applies instantly (flip -> saved -> done) because reverting it is cheap; an identity field (name, email, anything with downstream references) gets an explicit save bar + cancel, because committing it isn't cheap to undo."
    when: Any settings field, at design time — classify by what reverting the change actually costs, not by input type.
  - id: group-by-task
    rule: Group settings by the job the user is trying to do, not alphabetically or by underlying data model. Hide advanced options behind one explicit click rather than flattening everything into view.
    when: A settings page with roughly 40+ individual settings — fewer than that reads fine ungrouped; past it, a flat list reads like a phonebook.
  - id: search-beats-scroll
    rule: Provide one search input that finds any setting regardless of nesting depth — type to filter, enter to jump, highlight the match, show its group path. This is the escape hatch from the grouping rule for power users, not a replacement for grouping.
    when: Same threshold as group-by-task — large settings surfaces specifically, not small ones.
  - id: dirty-state-dot
    rule: Every changed-but-unsaved setting shows a visible dot/marker and offers a revert/cancel action, so an in-progress edit is never silently ambiguous.
    when: Any field using the explicit-save-bar model (see blast-radius-save-model) while it has unsaved local changes.
  - id: reveal-once-secret-display
    rule: A newly generated or newly revealed secret value (API key, access token, access key) displays in full exactly once, at the moment of creation or an explicit reveal action — the UI provides no later path back to the full value. After that moment the value shows fully masked, or truncated to a short identifying fragment (e.g. a trailing 4 characters), never the complete value again. If the user loses it, the only recovery path is deleting/expiring the value and creating a new one — never a silent re-reveal.
    when: Any settings surface that generates, displays, or reveals a secret credential the user must copy out (API keys, access tokens, webhook signing secrets).
  - id: settings-single-source
    rule: Declare each setting once (key, type, default, allowed values) and read it from that one place everywhere in the app; a control writes that one place. Changing a setting changes the app at once (theme, text size, units, and so on), with no hard-coded copies of the value. A small settings page that fits one or two viewport heights needs no search, no grouping and no table of contents; the single source still applies.
    when: "Any app with a settings screen, including a mockup: the controls that can be real should drive the visible app."
  - id: row-shows-current-value
    rule: "A settings row that opens to a choice shows its current value at the right, before the chevron, so the person can read the settings without opening each one. An empty value reads 'Add' or 'Not set'."
    when: "Settings rows that open a picker, sheet or sub-page."
  - id: preview-beside-settings
    rule: "When settings change how something looks or reads, such as a theme, an email, a widget or a published page, show a live preview beside them that updates as each setting changes."
    when: "Settings for anything visual or anything other people will see."
defining:
  - destructive-quarantine
  - blast-radius-save-model
  - group-by-task
  - search-beats-scroll
  - dirty-state-dot
  - reveal-once-secret-display
  - settings-single-source
fitsPages:
  - dashboard
  - app
avoidPages:
  - landing
  - marketing
---
