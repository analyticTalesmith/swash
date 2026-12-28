---
id: onboarding-permissions-notifications-polish
name: Onboarding, Permissions & Notification-Center Polish
summary: "Guidance for first-run disclosure and coach marks, sharing permissions, and persistent notification centres."
scope: pattern
appliesTo:
  - onboarding
  - progressive disclosure
  - coach mark
  - coachmark
  - spotlight tour
  - first run
  - first-time user
  - permissions
  - sharing
  - role picker
  - access level
  - invite
  - least privilege
  - notification centre
  - notification drawer
  - inbox
  - unread
  - mark all read
  - account setup
  - sign-up flow
  - permission prompt
  - paywall
  - skip
  - personalising
  - onboarding length
  - first visit
  - paywall
requirements:
  - id: progressive-disclosure-two-level-limit
    rule: "Show only the most frequently-needed options up front; defer secondary/advanced options to a subsidiary screen or expansion reachable on request. Two hard constraints make this work rather than just hide complexity: (1) the initial set must genuinely cover what users need often — secondary features should be needed only rarely, not moved there just to declutter — and the path to them needs strong \"information scent\" (a label that sets accurate expectations about what's behind it); (2) keep to two levels, since people lose their way once disclosure nests deeper — if a hierarchy needs a 3rd level, that's a signal to simplify the design, not to add another layer. Progressive disclosure (hierarchical: core vs. advanced) is a distinct pattern from staged disclosure/wizards (linear: sequential steps) — don't reach for one when the real structure is the other."
    when: Any interface or first-run flow with more options/settings than a novice user needs to see immediately.
  - id: coach-mark-last-resort
    rule: "Use a coach mark (a spotlight and tooltip pointing at an interface element, possibly in a tour) as a last resort after addressing the underlying interface complexity. Limit a tour to roughly 3-4 coach marks to avoid overloading working memory. A coach mark can obstruct the element it explains and be dismissed mid-task, so prefer a modeless guided tour that lets users interact with the real element when the flow allows."
    when: A first-run experience or a newly-added feature where users need a pointer to a specific UI element's function.
  - id: permission-tier-least-privilege
    rule: "Structure sharing/access UI around a small, named, ordered set of permission tiers (e.g. Read -> Triage -> Write -> Maintain -> Admin) rather than a flat list of unrelated toggles, and state the guiding principle explicitly in the picker's own copy or help text: assign the tier that fits what someone actually needs to do, never more access than that. This is a real, explicit least-privilege principle, not just an implementation detail — surfacing it (e.g. a one-line description under each role option explaining who it's for) helps the person granting access choose correctly instead of defaulting to the broadest tier out of uncertainty."
    when: Any invite flow, role picker, or access-level control for sharing a resource with another person or team.
  - id: notification-drawer-badge-and-unread
    rule: "A persistent notification centre needs a badge on its entry point showing the unread count when nonzero; hide it when there are no unread notifications. Inside the drawer, use bold type as the primary unread signal."
    when: Any persistent, revisitable notification list (a bell-icon drawer or dedicated notifications page), not a transient toast.
  - id: notification-grouping-and-bulk-actions
    rule: "When a notification list is long enough to need grouping, organize it by category using an accordion (collapsible headers), with only one category open at a time and the first category open by default — but if the user closes and reopens the drawer, restore whichever category state they left it in, don't reset to the default. Keep the category count low: more than 3-4 categories is not recommended. Provide bulk-action menu items for \"Mark all read\" (the whole list) and, for grouped drawers, a separate \"Mark [category] read\" scoped to just the open category — these are two distinct, both-needed actions, not one generalized to the other."
    when: A notification drawer/list long or varied enough to warrant category grouping, or any notification list offering a mark-as-read action.
  - id: permission-explained-at-need
    rule: "Ask for a device permission (notifications, camera, contacts, location, health data) at the moment the feature needs it, not all at launch, and show the app's own short explanation first: what it is for, what the person gets, and a 'Not now' choice. Offer another way through where one exists, such as typing an address instead of sharing location. The system prompt comes only after the person chooses to go ahead."
    when: "Any flow that needs a device or system permission, during setup or later."
  - id: optional-setup-steps-skippable
    rule: "Let the person skip any setup step the product does not strictly need, with a visible 'Skip' or 'Not now'. When skipping costs them something real, say what in one line and still let them skip. Skipped steps stay reachable later, from settings or a setup checklist."
    when: "Any onboarding or setup flow with steps that are optional for using the product."
  - id: value-before-account
    rule: "By default, let people see or use the product before asking for an account, and ask for it when they have a reason: to save, to act, to pay or to come back. Ask for the account first only when the product cannot work without it, such as a bank, a regulated service or a shared space. Collect slow or regulated details after first use where the law and the product allow."
    when: "Planning the order of a sign-up or onboarding flow."
  - id: setup-wait-only-when-real
    rule: "Show a working or 'building your plan' wait in setup only when real work is happening, and let its length follow that work. A staged wait to make a result feel earned is fake progress. Questions before a plan or paywall are fine when each answer changes what the person gets."
    when: "A setup flow that shows a wait, a generated plan or a personalised result before real use or a paywall."
  - id: ask-only-what-first-use-needs
    rule: "Before the first main screen, ask only what the first use needs. Teach each feature on its first visit rather than in one long tour up front, and show no paywall before the person has seen the product work."
    when: "The screens between opening an app for the first time and its first main screen."
defining:
  - progressive-disclosure-two-level-limit
  - coach-mark-last-resort
  - permission-tier-least-privilege
  - notification-drawer-badge-and-unread
  - notification-grouping-and-bulk-actions
fitsPages:
  - dashboard
  - app
avoidPages:
  - landing
  - marketing
---

