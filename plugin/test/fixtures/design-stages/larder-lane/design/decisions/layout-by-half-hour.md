---
id: layout-by-half-hour
date: 2026-12-13
decision: Tonight follows layout B, the bookings grouped by half hour with each group headed by its covers against 40 seats, and the selected booking in a panel beside the list.
reasonType: requirement
considered:
  - option: layout A, a bar chart of the night leading, then the next arrivals and a table
    whyLost: The chart answers "how full" and the table "who", so the host reads two regions and matches the times by eye; the chart also takes the first screen on a phone and a tablet before any booking shows.
  - option: layout C, the next arrivals large in a column, the night as a time grid of names
    whyLost: The grid shows names and an allergy flag only, so an allergy note away from the next 45 minutes is not in words in its row (S-C1.1), and status and table are missing from most bookings.
files: [design/work/layout-b/manifest.json]
---

This choice was made by the agent standing in for the person on 2026-12-12 and kept on 2026-12-13, when the layouts were redrawn smallest width first for the phone, tablet, laptop and desktop canvases, at the person's request ("Run through the
stages and pick at each one for me; I'll look at everything at the end"), and is for the person to review. Layout B
meets every story in `design/stories.md` in one region: S-A1 (time order, stacked rows on a phone), S-A2 (each half
hour's covers written beside a bar against the seat line, "Over" in words), S-B1 (actions in the selected row on a phone, in the detail panel from the tablet up) and
S-C1 (notes in words in the row). Taken from the others for the directions: from C, mark the next arrivals so they
stand out in the list.
