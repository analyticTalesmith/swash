# Larder & Lane front of house: product

## Job to be done

When a dinner service is running and someone walks in or calls, I want to see at a glance who is coming, when,
and how full that half hour is, so that I can say yes or no in seconds and seat people without a clash or a
missed allergy. Then, by how often they happen:

1. Read tonight's bookings in time order, and the next ones coming.
2. Check how full a half hour is before saying yes.
3. Mark a booking arrived or seated.
4. Add a walk-in or a phoned-in booking.
5. Read a table's allergy and dietary notes before the order goes in.

## Who it is for

Mira, the host, on the host stand's tablet through a five-hour service, interrupted every few minutes, often
with a guest in front of her. Tomás, the floor manager, on a laptop before service, checking the night's shape and
the notes. Both know the restaurant; neither wants to learn software.

## Context of use

Tablet 1024×768 by touch (the main device), laptop 1280×800 with mouse and keyboard, a phone at 375 wide by touch
as a fallback. Sessions last a whole service. Keyboard users (Tomás) and screen-reader users are supported. The
data is tonight's only; it loads once and refreshes on demand. In the design stages the data is sample content.

## Data, as the app sees it

A service has a date, hours (17:00 to 22:30) and 40 seats. A booking has a time (on the half hour or quarter), a
guest name, a party size (1 to 12), a table or none, a status (booked, arrived, seated, left, no-show), an
optional note (allergy, dietary or other) and a phone number.

| Awkward case                | Example                                                                  |
| --------------------------- | ------------------------------------------------------------------------ |
| Longest guest name          | Anna-Katharina Weißenberger-Oyelaran                                     |
| Longest note                | Severe peanut and tree-nut allergy, carries an adrenaline pen; no sesame |
| Party larger than any table | 12, needing two tables joined                                            |
| Over capacity               | 19:30 holds 42 covers against 40 seats                                   |
| No bookings yet             | a quiet Monday before anyone has called                                  |
| Failed load                 | the network drops at the host stand                                      |

## Scope

### In

| Capability                            | Why                                      |
| ------------------------------------- | ---------------------------------------- |
| Tonight's bookings by time            | the host's first question                |
| Covers per half hour against seats    | "can I seat four at 8?"                  |
| Mark arrived, seated, no-show         | the host's most frequent action          |
| Add a booking or walk-in              | the second most frequent action          |
| Allergy and dietary notes, unmissable | the sector protects them; harm if missed |

### Later (not in this version, do not build)

- A floor plan with tables to drag guests onto.
- Other dates than tonight.

### Out (never in this product)

- Online booking by guests, deposits, payments, SMS.

## Locations and views

- **Tonight** (`/`): the overview and the bookings list. The only view in this version.
- **Add booking** (a panel over Tonight, `?add=1`): opened from the view's action, closed back to the list.

## Information hierarchy

- **First:** the next bookings coming and how full the evening is, half hour by half hour; the add action.
- **Second:** the full list of the night's bookings with status and notes.
- **On demand:** a booking's phone number and full note.
- **Phone:** the next bookings first, then the busy-ness as a compact strip, then the rest of the list as rows.

## Grounding

Looked up with the `knowledge-search` tool (`kind: ux`) and read with `knowledge-get`:

- `list-detail-layout`: creating a record in a panel over the list (`edit-in-panel-over-list`).
- `application-empty-states`: an empty view gives its reason and the next action.
- `responsive-table-to-cards`: the bookings table becomes stacked rows on a phone, actions kept.
- `form-layout`: the add form in one column, and "say what happens next" beside the commit button.
- `app-shell-layout`: one navigation pattern per width.
- `data-visualization-polish`: the covers chart's empty and colour-blind-safe states.

Not grounded: no entry for a restaurant's covers-by-time view or for allergen marking in a list; the
hospitality sector entry ("allergens marked by text, not only symbols") stands in for the second.
