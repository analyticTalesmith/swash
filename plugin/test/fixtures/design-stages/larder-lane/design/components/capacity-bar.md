---
id: capacity-bar
aliases: [half hour heading, covers bar, how full]
code: src/pages/TonightPage.tsx
variants: [default, over]
states: [default, over, empty]
---

## Use it for

The head of each half hour in tonight's list: the time, a bar of the covers seated in it against a line at the 40
seats, and the number written beside it ("42 of 40 seats · Over"). Over capacity is the bar in the full brand green
and the word "Over" in bold, never the colour alone (`data-visualization-polish`). The list above the half hours
leads with one sentence saying which are over and when there is room again, and a key for the seat line; the bar
is hidden from assistive technology because the written numbers carry it.

## Do not use it for

A trend over days or a comparison between services: a chart with axes fits that. Not for anything but covers
against seats.
