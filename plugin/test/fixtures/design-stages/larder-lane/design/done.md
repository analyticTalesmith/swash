# Larder & Lane front of house: definition of done

"It renders" is not done. Done means Mira and Tomás could run a service with it without being told how, on the
tablet, the laptop and a phone. Walk this file before saying the build is finished.

## What success looks like

At 19:10 a couple walks in. Mira glances at Tonight on the tablet: 19:30 is at 38 of 40, so she seats them now,
taps Add booking, types "Walk-in, 2", saves, and the row lands at 19:10. Table 6's note says "Allergy: severe
peanut" in words in the row, and she tells the server. Tomás, on the laptop, reads the night's shape before
service by keyboard alone.

## What failure looks like

An allergy shown only as a red dot; a chart whose "full" is a colour and nothing else; a phone list that scrolls
sideways; an empty night that shows a bare table; a failed load that keeps last night's rows; a panel that loses
focus when it closes.

## Checklist

### 1. Build and contract

- [ ] It runs in the dev server with no console errors, on the sample data, in each state (`?state=empty|loading|error`).

### 2. Coverage

- [ ] Every `open` cell in `coverage.md` has been tried and works.

### 3. Stories

- [ ] Every acceptance criterion in `stories.md` is met.

### 4. Viewports and inputs

- [ ] Phone, tablet, laptop and desktop: no overlap, no sideways scroll, touch targets at the rule's size.
- [ ] Keyboard only: every task can be done, and focus stays visible.

### 5. Accessibility

- [ ] The design check reports no findings at 375 and 1280; state never shown by colour alone.

## Common ways builds of this kind of product fall short (check each one)

1. **Allergy as a symbol:** a coloured dot or icon with no words (S-C1.1).
2. **Capacity as a colour:** an over-capacity half hour shown only in red (S-A2.2).
3. **Self-report instead of checking:** saying "done" without walking this file.
