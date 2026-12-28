---
id: app
name: App screen
summary: A screen people use again and again to do things; speed, states and familiarity matter more than first impressions.
reading: used
canvases:
  - { name: phone, width: 390, height: 844 }
  - { name: tablet, width: 834, height: 1194 }
  - { name: desktop, width: 1280, height: 800 }
---

## How it is seen

People come back with a goal, often in a hurry or distracted, and their hands learn where things are. A screen is seen in many states: empty, loading, full, failed, offline, with too much or too little content. The whole screen is the frame; it rarely scrolls as a story. A signed-in tool used for hours in a desktop browser is a web app.

## Unit and success

**Unit:** the screen, or one state of it, and its job is one moment: what this person needs now, within reach, with the rest a step away. This is the design-thinking core (the plugin's `design-start/thinking.md`) applied to a tool that is used again and again, so a moment is judged by whether the person's hands find what they came for.

**Success:** in this moment, on this device, the person does the main thing without searching, and sees the result and the way back. Example: a blog reader partway through a post on a phone has progress, save and share in the thumb tray at the bottom, while the site's navigation waits until they scroll back or finish.

**Fails when:** every option is shown at once, or the main action is out of reach for the hand holding the device. Example: a bottom bar with the site's six sections while the reader is mid-post, and the share control in the top corner.

**Pictures:** a picture here earns its place only if a stranger can name it at a glance at the size it is shown; read the `pictures` entry before drawing or choosing one.

## What it needs

Navigation that stays put and tells people where they are. Every component designed in all its states, including focus, disabled, loading and error. Consistent placement of actions across screens, platform conventions where people expect them, and density that suits the task. Clear feedback after every action, and a way back from mistakes.

## What fails

Designing only the full, happy state, marketing-style hero layouts inside a tool, moving controls between screens, actions hidden behind gestures with no visible path, and content that overflows its container when real data arrives.

## How to make it

1. Make it look and work like an app: navigation that stays put, controls that read as what they are (a button is not mistaken for a tab), and touch targets that can be seen.
2. On a phone, use bottom navigation without the brand in it, turn table rows into tappable rows that open to the rest, and put filters in a tray that opens when needed. In a list, prefer compact rows; give each item a picture only when the picture helps the person choose.
3. Keep scrolling inside the panel that holds the content, so the page behind does not scroll with it.
4. Set forms in one column. Group related fields; put unrelated inputs side by side only in a settings or filter panel.
5. Keep settings calm: group them by what the person is trying to change, with headings, rather than one long mixed list.
6. Design every state the brief names (empty, loading, error, a full real case) as well as the ideal one, and render opened menus, sheets and dialogs as well as the closed screen.
7. In a sign-up or setup flow, render each data screen empty, filled, with a field error and with its button sending. On a phone, also render it with the keyboard open, and keep the primary action visible above the keyboard.

## Bringing in an aesthetic and a sector

An app must still feel like an app in any aesthetic, because people's hands learn it. Navigation stays where
it is and reads as navigation. Controls look like what they are and keep their touch size. States, feedback and
the route back from a mistake work as they would in a plain app.

An aesthetic usually lands in:

- the top of the home screen: greeting, header, brand moment;
- one framed hero element, such as a featured item, a balance's frame or a goal;
- illustration, empty states, celebrations and onboarding;
- the surface itself (background, texture, the shape of cards and buttons) and the accent colour;
- motion on arrivals and successes, never on repeated actions.

Map the sector's protected zones onto the screen's parts: the rows, figures, forms and confirmations that
carry them stay plain and legible inside the theme. Then take the aesthetic's level onto the rest:

- **A touch:** one framed element and the accent colour; everything else a plain, well-made app.
- **Themed:** the surfaces, the header, the cards and the illustration in the aesthetic. Lists, forms and
  navigation keep plain type and clear contrast.
- **Immersive:** the whole screen is the aesthetic's world, as in a festival or game app. The protected rows
  and the navigation still read at a glance, and repeated tasks stay fast.

Because people return to an app many times, decoration costs more here than on a page seen once: put the most
of it where people pause, and the least where they work.
