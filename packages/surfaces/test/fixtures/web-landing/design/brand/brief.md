---
id: brief
name: Lumen
registers: [calm, functional, warm]
media: [web]
audience: People who keep notes on more than one device and have lost or misplaced some; they arrive mostly on a phone, with a computer a close second, often from a link or search about notes not syncing.
job: Start using Lumen free, trusting that their notes follow them to every device.
locked:
  - The teal primary colour (decision primary-is-teal)
  - Text sizes in rem (decision text-sizes-in-rem); the px fine print in styles/site.css stays on purpose so the check reports it
  - Inter for body text and Source Serif 4 for the display heading
  - One primary button as the only call to action
  - The line Free for personal use as the only pricing statement
stack: Plain static HTML with the project's own CSS, no framework; one page built only from the sample's tokens.
---

# Brief: Lumen landing page

## Request

A landing page for Lumen, a notes app. Audience: people who lose notes across devices. Job: get them to try it.

## Challenge

What was asked is a landing page for Lumen; what it must achieve is getting people who lose notes across devices to try it, so it has to prove "your notes are everywhere you are" before it asks for anything.

The person accepted the challenge to the form: a one-screen hero with a single button is not enough for people who have lost notes before. The page must show how syncing works and which devices it covers before it asks them to start.

## Questions and answers

The person accepted every proposed answer except the third, where they chose generic devices.

1. **Purpose.** Start using Lumen free; your notes follow you to every device. The call to action is the one primary button.
2. **Audience, where and device.** People who keep notes on more than one device and have lost or misplaced some. Most arrive on a phone, with a computer a close second, so the page is designed for a phone first.
3. **Devices and how sync works.** Generic devices only: "phone, tablet and computer". No named platforms and no technical claims about how sync works.
4. **Existing system and what must not change.** The teal primary and its decision, text sizes in rem, Inter and Source Serif 4, and the one primary button. The deliberate px fine print stays so `prism check` still reports it.
5. **Examples liked or disliked.** None. The person will react to the layout and direction pictures instead.
6. **Feel.** Calm, leaning functional, slightly warm rather than formal. Registers: calm, functional and warm, with warm the lightest of the three. Medium: web.
7. **Stack, limits, approval and history.** Plain static HTML with the project's CSS, one page, only the sample's own tokens. The person approves. Nothing has been tried before beyond the current hero.
8. **Where visitors arrive from.** A link or search result about notes not syncing, so the top of the page names that problem.
9. **Pricing.** "Free for personal use." stays the only pricing statement; no plans or prices are invented.

## Content

- The problem the reader has: notes lost or stranded on one device.
- The promise: write once, find it anywhere, share it when you are ready (the page's existing lead line).
- How syncing works, in plain words and without technical claims.
- The devices it covers: phone, tablet and computer.
- The one call to action: start using Lumen.
- The fine print: free for personal use.

## Assumptions to confirm

- **Devices are generic ("phone, tablet and computer").** Why: the sample says nothing about which platforms Lumen runs on, and the person chose not to name any. Confirm the real platforms before the page ships.
- **How sync works is described without technical claims.** Why: nothing in the sample says how syncing works (for example, whether it works offline, how fast it is or whether notes are encrypted). Any such claim needs a real fact from the person first.
- **Visitors arrive from links and searches about notes not syncing.** Why: this was proposed and accepted, but there is no traffic data behind it.
- **There is no list of features beyond syncing, finding and sharing.** Why: the lead line names only these three; anything else would be invented.
