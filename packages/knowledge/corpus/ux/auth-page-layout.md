---
id: auth-page-layout
name: Auth / Login-Signup Page Layout
summary: The structure of a login/signup page, specifically the interaction between password-based auth and SSO/social-auth options.
scope: component
appliesTo:
  - login
  - signup
  - sign in
  - auth
  - authentication
  - sso
  - oauth
  - social login
  - sign-up flow
  - account setup
  - verification code
  - one-time code
  - magic link
  - two-factor
  - authenticator
  - passkey
  - recovery codes
requirements:
  - id: single-page-conditional-sso
    rule: Don't split login into two separate pages (email on page one, then password or an SSO redirect on page two) purely to support SSO detection. A two-page split breaks password-manager autofill, and forces users to recall which email/provider they originally signed up with. Instead, use a single page with email and password fields both visible by default; once the user has typed an email, detect if SSO is enabled for that domain and reveal/prioritize the SSO option in place, without navigating away.
    when: Any web login page that needs to support both password-based auth and SSO for at least some users. A mobile sign-up that asks one thing per screen follows mobile-signup-split-keeps-autofill instead.
  - id: disable-not-hide-password-when-sso-required
    rule: If a detected user's account requires SSO (password login isn't a valid option for them), disable the password field with an explanation rather than hiding it. Hiding it silently is more disorienting than showing why the option isn't available right now.
    when: A login page where SSO is mandatory for at least some accounts/domains and password login coexists as an option for others.
  - id: oauth-divider-separates-methods
    rule: When both social-login (OAuth) buttons and a traditional email/password form appear on the same page, separate them with a visible divider (e.g. a horizontal rule with "or" text) rather than placing them adjacent with no boundary. Without a clear separator, it's genuinely ambiguous to a user whether they're expected to fill in the form AND click a social button, or choose one path exclusively — the same single-page-clarity concern the two-page-login critique above is about, applied to method choice instead of a page split.
    when: Any auth page offering more than one sign-in method on the same screen.
  - id: mobile-signup-split-keeps-autofill
    rule: "A mobile sign-up may ask for the email and the password on separate screens, but each screen must keep password-manager autofill working: mark each field with its autocomplete purpose (email or username, new password, one-time code), and carry the email onto the password screen as a username field the password manager can read, even if it is shown read-only."
    when: "A mobile sign-up or setup flow that asks for the email and the password on different screens."
  - id: code-check-screen
    rule: "A screen that asks for an emailed or texted code names where the code went, with a way to change it, offers a resend that counts down until it is allowed, accepts the system's one-time-code autofill and paste, and is designed in its empty, typing, checking and wrong-code states. A wrong code says so beside the field and keeps the person on the screen."
    when: "Any sign-up, sign-in or verification step that sends the person a code or a link to confirm an email or phone number."
  - id: two-factor-setup-recovery
    rule: "Two-factor setup offers the stronger methods, a passkey or an authenticator app, alongside a text-message code, and says plainly what each needs. It ends by showing recovery codes, with a step to copy, download or print them before finishing, and says where to find them again."
    when: "Any flow that sets up two-factor sign-in or a passkey."
defining:
  - single-page-conditional-sso
  - disable-not-hide-password-when-sso-required
  - oauth-divider-separates-methods
---

## About

Make the sign-in path clear when offering both single sign-on and password authentication.
