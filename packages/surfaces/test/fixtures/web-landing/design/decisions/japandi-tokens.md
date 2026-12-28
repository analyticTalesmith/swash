---
id: japandi-tokens
date: 2026-12-03
decision: Add the Japandi direction's colour roles, a section heading size and a
  spacing scale, and move teal 600 into the sRGB gamut so white text on the
  primary meets the contrast floor in the browser.
reasonType: requirement
considered:
  - option: Keep teal 600 at oklch(0.55 0.11 195)
    whyLost: "It lies outside the sRGB gamut; browsers render it as #008585, and
      white text on it measures 4.47:1, below the floor, although the token's
      description claimed 4.60:1."
  - option: Type the sand, charcoal and stone values in the page
    whyLost: The build skill forbids values outside the system; the checks would
      report every one as off-system.
  - option: Use the colour generator's palette for the brand teal
    whyLost: Its neutral-with-accent scheme gives grey neutrals and its analogous
      scheme tints them toward teal; neither gives the sand grounds the chosen
      Japandi direction rests on.
files:
  - design/tokens/color.json
  - design/tokens/space.json
  - design/tokens/text.json
---

Accepted by the agent standing in for the person on 2026-12-03, at the person's request, for review; the person has not yet confirmed it. The chosen direction (decision direction-japandi) needs a sand page background, a panel surface, thin warm rules, warm charcoal text, a muted stone for secondary text and a timber tone for the device icons and step numerals; the system had none of these roles. Each text pair was measured and its ratio written in the token's description. The teal stays teal 600 (decision primary-is-teal) and only moves to the nearest in-gamut value that the contrast generator found (#008484, 4.53:1 with white). The section heading size is new, and the spacing scale comes from the spacing generator (4 px unit, geometric, ten steps).
