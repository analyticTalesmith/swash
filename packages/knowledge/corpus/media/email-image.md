---
id: email-image
name: Email image
summary: A header, banner or inline picture inside a marketing or outreach email, met as a glance in an inbox and then a scroll on a phone, often with images blocked or the client turned dark.
reading: glanced
keywords: [email, newsletter, email header, newsletter header, email banner, outreach email, marketing email, inbox, inline picture, email picture, mailing, campaign email, header image, banner]
canvases:
  - { name: header, width: 600, height: 200, fixed: true }
  - { name: banner, width: 600, height: 300, fixed: true }
  - { name: inline, width: 600, height: 400, fixed: true }
---

## How it is seen

An email picture is met in two moves. First a glance in the inbox, where only the sender and the subject show; then, once the message is opened, a scroll, most often on a phone. The reading column is about 600 pixels wide and shrinks to roughly 320 on a small screen, so a picture is judged narrow. Before the person sees it at all, the client may hold it back until they ask for images, so the first thing many readers meet is an empty box with its alt text. When the client turns dark, it may darken the ground behind the picture or invert colors, and a transparent edge may take on the ground's color. Clients differ: some darken only light grounds, some invert light and dark alike, and some leave the picture alone, so the picture is made to hold under all three. Nearly every client draws a PNG or JPEG, but SVG is patchy (Outlook for Windows drops it, and Gmail sometimes turns it into a still bitmap) and web fonts work in only a minority of clients, so a font that is not drawn into the picture falls back to whatever the client has. A picture here is not a web hero (nothing can be hovered, nothing animates) and it is not a feed post (the reader chose to open the message, and the words around it are part of the same email).

## Unit and success

**Unit:** the picture, and it is one beat: one thing the reader should take from the email, said once. This is the design-thinking core (the plugin's `design-start/thinking.md`) for a picture the reader may never see drawn, so its message also has to live in the alt text and in the words beside it.

**Success:** with images off the alt text alone gives the email's point; with them on, the picture holds on a white inbox and on a black one, reads at phone width, loads quickly, and does not repeat the whole message. Example: a 1200 by 400 PNG at 62 KB shows "Your year in review is ready" on the brand's own navy, with an edge that holds on white and on black; its alt text reads "Your 2026 year in review is ready: see your top projects", and the same headline sits as live text just below it.

**Fails when:** the message exists only as pixels, the picture depends on a ground it does not carry, or it is too heavy to appear before the reader scrolls on. Example: an inline SVG with a web font and a transparent ground, 1.2 MB, with the alt text "header", which shows as a blank box with one word in a client that drops all three.

## What it needs

**PNG, with the words drawn in.** Because SVG and web fonts are patchy across clients, the picture is a PNG (or a JPEG for a photograph), and any text in it is drawn into the image. The words that matter also appear as live text in the email, so they survive images being off, a screen reader and a translation.

**Alt text carries the message.** It says what the picture says ("Spring sale: 30% off all plans until 30 April"), not what it shows ("banner"). Write it for the person who sees only a gray box.

**It holds on light and dark.** The picture brings its own solid ground, or edges that read on both a white and a black ground. A transparent edge picks up a light fringe (a halo) when a client darkens the page, and dark words drawn straight onto transparency vanish. Look at it on both grounds before keeping it.

**Light enough to load.** Keep each picture under 100 KB and all of an email's pictures together under about 300 KB, so it appears before the reader gives up. A flat design with few colors compresses far better than a photograph; reduce dimensions and colors before reaching for blur or heavy compression, and say by how much a photograph is over when it cannot be brought under.

**At email widths.** Design for a 600 pixel column and export at twice that (1200 wide) so it stays sharp on a dense screen. Check it at 600 and at about 320: the headline must still be readable at the smaller width, so set it large and in few words. Keep the one important thing away from the edges, where a client may crop or add padding.

**One beat.** The picture carries the one point of the email. Offers, dates and links belong in live text that a reader can select, tap and translate.

## Forms

- **Header:** the top of a newsletter or campaign. It names the sender or the edition and, where there is news, the news. It is short in height so the first words of the email stay above the fold.
- **Banner:** a promotion or announcement with one action. The offer is the headline; the action is a live button or link beside or below it, not drawn into the picture only.
- **Inline picture:** a product shot, a diagram or an illustration in the body, each with alt text that says what the reader should take from it, and a caption in live text when the point matters.

## What fails

A message that exists only in pixels. Alt text that names the picture instead of the point. Transparent edges that show a halo on a dark inbox, or dark text with no ground behind it. Thin strokes and small type that blur at 320 pixels. A header so tall that it pushes the words out of the first screen. A picture that repeats the email's whole body, or an offer drawn in so it cannot be selected. Files that weigh more than the message is worth.

## How to make it

At the layout stage:

1. Write the beat first: what the reader should take from the picture, then the alt text that says it, then the live line that goes beside it.
2. Choose the form (header, banner or inline) and the canvas, at 600 wide. Ask where the picture goes; with no answer, make the header.
3. Give it its own ground. Put the headline in few words, large enough to read at 320 wide, and keep the brand recognizable.
4. When motion is asked for, say that some clients (Outlook for Windows among them) show only the first frame of an animation, and make that frame carry the whole message.

At the build stage:

5. Draw it as the shared pictures guidance says, looking at it at 600 and at 320 wide and on a light and a dark ground, and revise until each reads.
6. Export it as a PNG at twice the canvas, check the size against the budget, and reduce it or say what is over.
7. In the final message give the file, its size, the alt text and the live line, and what was changed to make it hold on dark.
