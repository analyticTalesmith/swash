---
id: public-user-profile-page
name: Public User-Profile Page
summary: Mastodon/Lemmy/Discourse-style public-facing identity pages — a dual-audience surface (the owner in edit mode, everyone else in read mode) with a filterable activity feed, pinned content, and an avatar/bio header.
scope: component
appliesTo:
  - public profile
  - profile page
  - user profile
  - avatar
  - bio
  - follow
  - following
  - follower
  - edit profile
  - pinned posts
  - mastodon
  - lemmy
  - discourse
  - identity page
requirements:
  - id: own-vs-others-profile-mode
    rule: "Render the profile-header action area conditionally on who is viewing: \"Edit Profile\" (inline/modal, on the same page, no navigation away) when the viewer is the profile's owner; \"Follow\" / \"Message\" / \"Connect\" (per the platform's social model) when the viewer is anyone else. Treat the underlying profile data as owner-editable but visitor-read-only, respecting whatever visibility settings the owner has set. This is the structural fact that makes a profile page a genuinely different surface from a private settings page, not a special case of one."
    when: Any public-facing profile surface viewable by someone other than its owner.
  - id: explicit-content-filter-not-implicit-tab
    rule: When a profile's activity feed can contain more than one content type (original posts, boosts/reposts, replies), expose that as an explicit, user-controlled filter (e.g. "Posts only," "Posts and boosts," "Posts and replies," "Everything") rather than folding extra content types silently into a tab labelled only "Posts."
    when: Any profile activity feed that mixes more than one content type under a single tab.
  - id: in-context-edit-entry-point
    rule: Reach the owner's "edit profile" action directly from the public profile view, opening inline or in a modal over the same page — not a link that navigates the owner away to a multi-step settings area and back.
    when: Any profile surface where the owner can edit their own displayed information.
  - id: pinned-content-disclosure-not-carousel
    rule: When a profile supports pinning a small number of featured items, show them collapsed/summarized by default with a single explicit control to reveal the full set, rather than an auto-advancing or manually-paged carousel.
    when: Any profile surface that lets the owner pin featured content to the top of their page.
  - id: avatar-never-sole-identifier
    rule: Always pair the avatar image with the visible text name (never rely on the image alone to convey identity), give the avatar `alt` text that includes the user's name, and render the name as the page's `h1` with section content following proper heading hierarchy beneath it.
    when: Any profile surface displaying an avatar image alongside a user's name.
defining:
  - own-vs-others-profile-mode
  - explicit-content-filter-not-implicit-tab
  - in-context-edit-entry-point
  - pinned-content-disclosure-not-carousel
  - avatar-never-sole-identifier
fitsPages:
  - app
avoidPages:
  - landing
  - marketing
---

