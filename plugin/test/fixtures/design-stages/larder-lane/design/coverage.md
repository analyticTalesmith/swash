# Coverage matrix: Larder & Lane front of house

Every `open` cell is an obligation the build must meet, with a note on how. `n/a` cells are out of scope and must
not be built. `later` cells are agreed for a later version. "The list" is tonight's bookings; "the panel" is Add
booking; "phone" is 375 wide.

## 1. Actions by input

| Object  | Action           | Mouse                   | Keyboard                                   | Touch                 | Screen reader                                        |
| ------- | ---------------- | ----------------------- | ------------------------------------------ | --------------------- | ---------------------------------------------------- |
| booking | mark arrived     | open: click Arrived     | open: Tab to Arrived, Enter                | open: tap Arrived     | open: button "Mark Okafor arrived"; status announced |
| booking | mark seated      | open: click Seat        | open: Tab to Seat, Enter                   | open: tap Seat        | open: button "Seat Okafor"; status announced         |
| list    | add booking      | open: click Add booking | open: Tab to Add booking, Enter            | open: tap Add booking | open: button "Add booking" opens a dialog            |
| panel   | save             | open: click Save        | open: Enter in the last field, or Save     | open: tap Save        | open: errors announced; "Booking added" announced    |
| panel   | close            | open: click Close       | open: Escape; focus returns to Add booking | open: tap Close       | open: dialog closed; focus on Add booking            |
| chart   | read a half hour | open: values written    | n/a: values are written, not on hover      | open: values written  | open: table of the same numbers                      |
| list    | retry a load     | open: click Try again   | open: Tab to Try again, Enter              | open: tap Try again   | open: error text announced                           |

## 2. States by representation

| State   | list                             | chart                                | panel                      |
| ------- | -------------------------------- | ------------------------------------ | -------------------------- |
| full    | open                             | open                                 | n/a                        |
| empty   | open: reason and Add booking     | open: "No covers booked yet"         | n/a                        |
| loading | open: placeholder rows, labelled | open: labelled placeholder           | n/a                        |
| failed  | open: message and Try again      | open: hidden with the list's message | n/a                        |
| invalid | n/a                              | n/a                                  | open: field error in words |
| over    | n/a                              | open: "Over" label beside the bar    | n/a                        |

## 3. Rules and failure states

- open · booking: an allergy note is shown in words in the row, labelled "Allergy", at every width.
- open · chart: the seat line and the number of covers are written; colour never carries "over" alone.
- open · load failure: the list says it could not load, keeps no stale rows, and offers Try again.

## 4. Stress values (layout must hold)

| Object  | Attribute  | Values                                                                                     |
| ------- | ---------- | ------------------------------------------------------------------------------------------ |
| booking | guest name | Anna-Katharina Weißenberger-Oyelaran · Li · Weißenberger-Oyelaran-Smythe · (none: walk-in) |
| booking | note       | the longest allergy note in `product.md` · none                                            |
| chart   | covers     | 0 · 40 · 42                                                                                |

## 5. Not in this product (do not build)

- n/a · floor plan: later.
- n/a · other dates: later.
- n/a · online booking, deposits, payments, SMS: out of scope.
