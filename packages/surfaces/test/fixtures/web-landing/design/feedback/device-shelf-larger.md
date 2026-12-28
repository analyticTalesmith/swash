---
id: device-shelf-larger
date: 2026-12-03
status: changed
target: { route: /, selector: .shelf }
width: 390
---

## Note

Written by the agent standing in for the person on 2026-12-03, at the person's request, for review; these are not the person's own words.

The row of devices is the proof that Lumen works everywhere, but on my phone it is the quietest thing in the top half: thin little icons and labels smaller than the sentence above them. Make Phone, Tablet and Computer read at the same size as the body text, with icons big enough to see at a glance, without making the row louder than the button below it.

## Change

Changed only the device row (`.shelf` in `index.html` and its rules in `styles/site.css`). The labels Phone, Tablet and Computer now use the body text size (`text.body`) instead of the fine print size, the icons grew from `space.6` to `space.7` with a slightly finer stroke so they stay light, and the gap between each icon and its label is `space.2`. Colours are unchanged (`color.detail` for icons, `color.foreground` for labels), so the teal button below stays the strongest thing in the hero. The `.icon` rule, used only in this row, is now scoped as `.shelf .icon`. The page's `index.html` as it was before the change is kept beside this note; the page itself is the after.
