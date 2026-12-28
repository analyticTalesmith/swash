# <Product>: definition of done

"It renders" is not done. Done means a person could do the real tasks without being told how, on each viewport
and with each input in the context of use. Walk this file before saying the build is finished, fix anything
unmet, and report each section as pass or fail with what was fixed.

## What success looks like

The brief's `success` outcomes, read back one by one, each with what a person would see in the build when it is
met:

- <outcome from the brief>: <what the person sees or does in the build, on which viewport>.

Then the business measure, where the brief has one, with how someone would observe it (the number, and where it
is read), beside the user outcomes:

- <the brief's business measure>: <how it is observed, and which user outcome it rides on>.

Then a short story of real use: the person does the frequent jobs end to end, on the large and the small
viewport, by mouse, keyboard and touch. Nothing surprises them, nothing is lost without a way back, and they
always know where they are.

## What failure looks like

The specific ways a build of this kind of product looks finished but is not: the missing keyboard path, the
gesture with no alternative, the blank empty state, the destructive action with no undo, the phone layout that
is the desktop squeezed.

## Checklist

### 1. Build and contract

- [ ] It builds and runs with no errors in the console, on the real data.

### 2. Coverage

- [ ] Every `open` cell in `coverage.md` has been tried and works; nothing `n/a`, `later` or out of scope was built.

### 3. Stories

- [ ] Every acceptance criterion in `stories.md` is met, walked in order on the real data, including the phone and keyboard ones.

### 4. Viewports and inputs

- [ ] Each viewport in the context of use: no overlap, no horizontal scroll, touch targets at the size `[rule: touch-target-minimum]` sets.
- [ ] Keyboard only: every task can be done, and focus is always visible and never lost after an action.

### 5. Accessibility

- [ ] Roles, names and states match the patterns cited in `stories.md`; changes are announced; text contrast `[rule: text-contrast-minimum]`, control and UI boundaries `[rule: non-text-contrast-minimum]`; state never shown by colour alone; reduced motion honoured.

## Common ways builds of this kind of product fall short (check each one)

1. <A specific failure for this kind of product, and the criterion or cell that prevents it.>
2. **Self-report instead of checking:** saying "done" without walking this file. Operate the build: press the
   keys, use the small viewport, read the accessibility tree.
