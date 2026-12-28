---
id: chat-messaging-thread
name: Chat and Messaging Thread
summary: "The message-log surface — Rocket.Chat/Mattermost/Zulip-style scrolling channel/conversation view: message history, composer, typing state, unread tracking, and (where offered) reply threading."
scope: component
appliesTo:
  - chat
  - messaging
  - message thread
  - conversation
  - channel
  - message log
  - unread messages
  - typing indicator
  - reply thread
  - rocket.chat
  - mattermost
  - zulip
  - slack
  - discord
requirements:
  - id: accessible-live-message-log
    rule: Mark the scrolling message-history region `role="log"` (implicit `aria-live="polite"`, `aria-atomic="false"`) so new messages are announced to assistive tech without interrupting the user, and give the region an accessible name via `aria-label`/`aria-labelledby`. Reserve `aria-live="assertive"` for cases where interruption is actually intended.
    when: Any chat/messaging thread's message-history container.
  - id: typing-indicator-debounce-and-autoclear
    rule: Don't emit a typing signal on every keystroke — debounce to a fixed interval. Always pair a typing indicator with an auto-clear timeout rather than relying solely on an explicit "stopped typing" event, which is lost if the sender disconnects mid-type.
    when: Any chat/messaging thread that shows a live typing indicator.
  - id: unread-divider-and-jump-to-first-unread
    rule: On opening a channel/conversation with unread messages, render a persistent visual divider at the first unread message and provide a direct jump/scroll-to-it affordance — don't rely on scroll position alone.
    when: Any chat/messaging thread's channel/conversation-open behaviour when unread messages exist.
  - id: threading-model-deliberate-tradeoff
    rule: Treat "replies inline in the main stream vs. a separate thread view vs. mandatory topic-per-message" as a real, consequential product decision to make deliberately, not a solved default.
    when: Any chat/messaging thread that supports replying to a specific prior message.
defining:
  - accessible-live-message-log
  - typing-indicator-debounce-and-autoclear
  - unread-divider-and-jump-to-first-unread
  - threading-model-deliberate-tradeoff
fitsPages:
  - app
avoidPages:
  - landing
  - marketing
---
