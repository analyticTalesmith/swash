# Larder & Lane front of house: user stories and acceptance criteria

Derived from the brief, `product.md` and the pattern library entries cited below. "Tablet" is 1024 wide by
touch, "laptop" 1280 with mouse and keyboard, "phone" 375 by touch. A criterion that starts with When or Then
continues the Given before it.

## A. Read the night

### S-A1 See tonight's bookings in time order

As Mira, I want tonight's bookings in time order with the next ones first in view so that I know who is coming.

1. Given a service with bookings, When Tonight opens, Then the bookings show in time order, each with time, name, party size, table and status.
2. Given the time is 19:10, When Tonight opens, Then the bookings from 19:15 on are marked as next.
3. Given phone width, When Tonight opens, Then each booking is a stacked row with time, name, party size and any allergy note, with no sideways scroll [pattern: responsive-table-to-cards].
4. Given no bookings yet, When Tonight opens, Then the view says there are no bookings for tonight yet and offers Add booking [pattern: application-empty-states].
5. Given the load fails, When Tonight opens, Then it says the bookings could not load and offers Try again.

### S-A2 See how full each half hour is

As Mira, I want each half hour's covers against the 40 seats so that I can say yes or no to a walk-in.

1. Given bookings, When Tonight opens, Then each half hour from 17:00 to 22:00 shows its covers as a bar against a line at 40 seats, with the number written beside it.
2. Given a half hour over 40 covers, When it is shown, Then it is marked over by a label as well as by colour.
3. Given a screen reader, When the chart is reached, Then a table of the same numbers is available.

## B. Act on a booking

### S-B1 Mark a booking arrived or seated

As Mira, I want to mark a booking arrived or seated in one tap so that the floor knows.

1. Given a booked guest, When Mira taps Arrived, Then the row's status reads Arrived.
2. Given keyboard, When Tomás tabs to a row's status action and presses Enter, Then the status changes and focus stays on the row.

### S-B2 Add a booking or walk-in

As Mira, I want to add a booking or a walk-in from anywhere in Tonight so that a guest at the stand is not kept waiting.

1. Given Tonight, When Mira taps Add booking, Then a panel opens over the list with name, party size, time, phone and note, the first field focused [pattern: list-detail-layout].
2. Given the panel, When Mira saves with no name, Then the name field says a name is needed and nothing is saved.
3. Given a valid booking, When Mira saves, Then the panel closes, the booking appears in its place in the list and the half hour's covers rise.
4. Given the panel, When Escape is pressed, Then it closes and focus returns to Add booking.
5. Given the panel, When it is open, Then one line beside Save says the booking appears on tonight's list at once [pattern: form-layout].

## C. Never miss an allergy

### S-C1 Allergy notes stand out

As Mira, I want every allergy note to stand out in the row so that it reaches the kitchen.

1. Given a booking with an allergy note, When it is shown, Then the note is in the row in words, marked "Allergy", not only by an icon or colour.
2. Given the longest note, When shown at phone width, Then it wraps in full within the row.
