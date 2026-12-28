---
id: api-explorer-interactive-docs
name: API Explorer / Interactive API Docs
summary: "The Swagger UI / Scalar / ReadMe / Bruno family: browse an API operation's schema, build a request against it, execute it, and read the live response, all inside the reference docs."
scope: component
appliesTo:
  - api explorer
  - interactive api docs
  - api reference
  - try it out
  - request builder
  - response viewer
  - openapi
  - swagger
  - swagger ui
  - scalar
  - readme.io
  - bruno
  - postman
  - code snippet
  - cors proxy
requirements:
  - id: proxy-vs-cors-request-architecture
    rule: Decide deliberately whether the interactive request is routed through the docs platform's own proxy server (bypassing the target API's CORS policy entirely, but exposing every credential the user enters to that proxy) or sent directly from the browser to the target API (the API must then allow the docs site's origin, allow credentials where the user sends them, and answer the browser's CORS preflight `OPTIONS` request with a success and those same headers, without demanding a token for it). Do not treat this as an implementation detail to skip.
    when: Any API explorer's "try it out" / execute-a-real-request feature.
  - id: sandbox-key-warning-for-interactive-credentials
    rule: Default interactive credential entry to a docs-scoped test/sandbox key, or carry an explicit warning before a user enters a real one — because the key is routed through the docs platform's own proxy servers and grants whatever access it has against live data.
    when: Any API explorer where a user can paste an API key or token into the try-it panel.
  - id: live-code-sample-sync
    rule: Regenerate the code sample live, in every supported language, as the user edits request parameters in the try-it panel — the request-builder form and the code-sample panel are not two independent widgets that happen to share a page.
    when: Any API explorer that pairs a request-parameter form with a code-sample panel.
  - id: try-it-out-explicit-mode-transition
    rule: Treat the read-only reference view and the "build and send a real request" view as two deliberately separated states, gated by an explicit user action — never execute a request as a side effect of merely viewing an endpoint's docs.
    when: Any API explorer's transition from browsing an operation's docs to executing a request against it.
defining:
  - proxy-vs-cors-request-architecture
  - sandbox-key-warning-for-interactive-credentials
  - live-code-sample-sync
  - try-it-out-explicit-mode-transition
fitsPages:
  - docs
avoidPages:
  - landing
  - marketing
---
