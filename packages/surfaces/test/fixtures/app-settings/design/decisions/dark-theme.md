---
id: dark-theme
date: 2026-12-04
decision: Keep light as the main theme and add a dark theme of deep slate, with lighter green and red whose labels turn dark.
reasonType: preference
considered:
  - option: Dark as the main theme
    whyLost: A settings screen follows the app around it; light suits the brief's plain, functional register, and dark follows the device.
  - option: Keep the light green and red with white labels
    whyLost: Green and red dark enough for white labels read poorly as text on a dark ground.
files:
  - design/tokens/themes/dark/color.json
---

Proposed by the agent on 2026-12-04, when the owner asked for dark mode from the beginning; the person has not yet confirmed the palette. Every pair was measured and its ratio written in the token's description; field and switch borders stay above 3:1 against both grounds.
