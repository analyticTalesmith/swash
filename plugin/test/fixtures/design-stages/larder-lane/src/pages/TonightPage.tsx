/*
 * Tonight: the host's view of tonight's bookings, grouped by half hour, each half hour headed by its covers
 * against the 40 seats (layout `layout-b`, direction `direction-painted-tile`, from design/work). Designed at the
 * phone first: below the tablet a row opens in place with its actions; from the tablet up the selected booking sits
 * in a panel beside the list. Knowledge entries: medium `web-app`, aesthetic `painted-tile`, sector `hospitality`, ux `list-detail-layout`,
 * ux `responsive-table-to-cards`, ux `application-empty-states`, ux `form-layout`, ux `effects-by-name`,
 * ux `data-visualization-polish`.
 * Colour reason: the brand's bottle green draws the tile where azulejo uses cobalt, the glaze-white ground and the
 * ochre come from painted-tile, and bookings, times and allergy notes stay plain, as hospitality protects them.
 * Stories: design/stories.md (S-A1 to S-C1). Open a state with ?state=empty|loading|error, the add panel with ?add=1.
 */
import { useMemo, useState } from 'react';
import { TileBorder } from '@/components/TileBorder';
import { Wordmark } from '@/components/Wordmark';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';

type Status = 'booked' | 'arrived' | 'seated' | 'left' | 'no-show';
interface Booking {
  id: number;
  time: string;
  name: string;
  size: number;
  table: string;
  status: Status;
  note: string;
  phone: string;
}

const SEATS = 40;
// The service's clock is fixed in this sample so "next" is stable; the real one reads the time.
const NOW = '19:10';
// A party holds its table for ninety minutes.
const HOLD = 90;
const STATUS_WORD: Record<Status, string> = {
  booked: 'Booked',
  arrived: 'Arrived',
  seated: 'Seated',
  left: 'Left',
  'no-show': 'No-show',
};

// Sample bookings: invented, standing in for the restaurant's own book.
const SAMPLE: Omit<Booking, 'id'>[] = [
  ['17:00', 'Haddad', 2, '3', 'left', ''],
  ['17:15', 'Brennan', 4, '8', 'left', ''],
  ['17:30', 'Nakamura', 2, '1', 'seated', 'Dietary: vegetarian'],
  ['17:30', 'Osei', 3, '5', 'seated', ''],
  ['18:00', 'Fitzgerald', 6, '10+11', 'seated', ''],
  ['18:00', 'Walk-in', 2, '2', 'seated', ''],
  ['18:15', 'Kowalczyk', 2, '4', 'seated', 'Allergy: shellfish'],
  ['18:30', 'Lindqvist', 4, '7', 'seated', ''],
  ['18:30', 'Moreau', 2, '9', 'seated', ''],
  ['18:45', 'Adeyemi', 5, '12', 'seated', ''],
  ['19:00', 'Rossi', 2, '3', 'arrived', ''],
  ['19:00', 'Chen', 4, '8', 'arrived', 'Dietary: no pork'],
  [
    '19:15',
    'Okafor',
    4,
    '6',
    'booked',
    'Allergy: severe peanut and tree-nut, carries an adrenaline pen; no sesame',
  ],
  ['19:15', 'Anna-Katharina Weißenberger-Oyelaran', 6, '10+11', 'booked', ''],
  ['19:30', 'Patel', 2, '1', 'booked', ''],
  ['19:30', 'Dubois', 3, '5', 'booked', 'Allergy: gluten (coeliac)'],
  ['19:30', 'Bianchi', 6, '', 'booked', ''],
  ['19:45', 'García', 2, '', 'booked', ''],
  ['20:00', 'Murphy', 8, '', 'booked', ''],
  ['20:00', 'Søndergaard', 2, '2', 'booked', ''],
  ['20:30', 'Ivanova', 4, '7', 'booked', ''],
  ['20:30', 'Li', 2, '9', 'booked', 'Allergy: sesame'],
  ['21:00', 'Thompson', 3, '', 'booked', ''],
  ['21:15', 'Nguyen', 2, '4', 'booked', ''],
  ['21:30', 'Al-Sayed', 4, '', 'booked', ''],
].map(([time, name, size, table, status, note], i) => ({
  time: time as string,
  name: name as string,
  size: size as number,
  table: table as string,
  status: status as Status,
  note: note as string,
  phone: `07700 900 ${String(400 + i * 7).padStart(3, '0')}`,
}));

const minutes = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));
const clock = (m: number) =>
  `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
const slotOf = (t: string) => clock(minutes(t) - (minutes(t) % 30));
const isNext = (b: Booking) =>
  b.status === 'booked' && minutes(b.time) >= minutes(NOW) && minutes(b.time) < minutes(NOW) + 45;

/** Covers sitting in each half hour of the service, counting every party still holding its table. */
function coversBySlot(bookings: Booking[]) {
  const slots: { label: string; covers: number }[] = [];
  for (let m = minutes('17:00'); m <= minutes('22:00'); m += 30) {
    const covers = bookings
      .filter(
        (b) => b.status !== 'no-show' && minutes(b.time) < m + 30 && minutes(b.time) + HOLD > m,
      )
      .reduce((sum, b) => sum + b.size, 0);
    slots.push({ label: clock(m), covers });
  }
  return slots;
}

/** The figure's headline: which half hours are over the seats, and from when there is room again. */
function capacityHeadline(slots: { label: string; covers: number }[]) {
  const over = slots.filter((s) => s.covers > SEATS).map((s) => s.label);
  if (!over.length) return 'Every half hour has room tonight.';
  const lastOver = minutes(over[over.length - 1]);
  const room = slots.find((s) => minutes(s.label) > lastOver && s.covers <= SEATS - 4);
  const list =
    over.length === 1 ? over[0] : `${over.slice(0, -1).join(', ')} and ${over[over.length - 1]}`;
  return `${list} ${over.length === 1 ? 'is' : 'are'} over the ${SEATS} seats${room ? `; from ${room.label} there is room` : ''}.`;
}

function Note({ note }: { note: string }) {
  if (!note) return null;
  const [kind, ...rest] = note.split(': ');
  const allergy = kind === 'Allergy';
  return (
    <p
      className={`mt-1 rounded-md px-2 py-1 text-sm ${allergy ? 'bg-allergy-tint text-allergy' : 'bg-muted text-foreground'}`}
    >
      <strong>{kind}:</strong> {rest.join(': ')}
    </p>
  );
}

function StatusActions({ booking, onStatus }: { booking: Booking; onStatus: (s: Status) => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      <Button
        className="h-11 px-4"
        aria-label={`Mark ${booking.name} arrived`}
        onClick={() => onStatus('arrived')}
        disabled={booking.status !== 'booked'}
      >
        Arrived
      </Button>
      <Button
        variant="outline"
        className="h-11 border-input px-4"
        onClick={() => onStatus('seated')}
        disabled={booking.status === 'seated' || booking.status === 'left'}
      >
        Seat
      </Button>
      <Button
        variant="outline"
        className="h-11 border-input px-4"
        onClick={() => onStatus('no-show')}
        disabled={booking.status !== 'booked'}
      >
        No-show
      </Button>
    </div>
  );
}

function AddBookingDialog({
  open,
  onOpenChange,
  onAdd,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onAdd: (b: Omit<Booking, 'id' | 'status' | 'table'>) => void;
}) {
  const [error, setError] = useState('');
  function save(form: HTMLFormElement) {
    const data = new FormData(form);
    const name = String(data.get('name') ?? '').trim();
    if (!name) {
      setError('Enter a name, or "Walk-in".');
      (form.elements.namedItem('name') as HTMLInputElement).focus();
      return;
    }
    setError('');
    onAdd({
      name,
      size: Number(data.get('size')) || 2,
      time: String(data.get('time') || NOW),
      phone: String(data.get('phone') ?? ''),
      note: String(data.get('note') ?? '').trim(),
    });
    onOpenChange(false);
  }
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-heading text-xl">Add booking</DialogTitle>
          <DialogDescription>A walk-in or a phoned booking for tonight.</DialogDescription>
        </DialogHeader>
        <form
          className="grid gap-3"
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            save(e.currentTarget);
          }}
        >
          <div>
            <label htmlFor="add-name" className="mb-1 block text-sm font-semibold">
              Name
            </label>
            <Input
              id="add-name"
              name="name"
              autoFocus
              autoComplete="off"
              className="h-11"
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? 'add-name-error' : undefined}
            />
            {error && (
              <p id="add-name-error" className="mt-1 text-sm text-destructive">
                {error}
              </p>
            )}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="add-size" className="mb-1 block text-sm font-semibold">
                Party size
              </label>
              <Input
                id="add-size"
                name="size"
                type="number"
                min={1}
                max={12}
                defaultValue={2}
                className="h-11"
              />
            </div>
            <div>
              <label htmlFor="add-time" className="mb-1 block text-sm font-semibold">
                Time
              </label>
              <Input
                id="add-time"
                name="time"
                type="time"
                step={900}
                defaultValue="19:15"
                className="h-11"
              />
            </div>
          </div>
          <div>
            <label htmlFor="add-phone" className="mb-1 block text-sm font-semibold">
              Phone
            </label>
            <Input id="add-phone" name="phone" type="tel" className="h-11" />
          </div>
          <div>
            <label htmlFor="add-note" className="mb-1 block text-sm font-semibold">
              Allergy or note
            </label>
            <Input id="add-note" name="note" placeholder="Allergy: …" className="h-11" />
          </div>
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Button type="submit" className="h-11 px-4">
              Save booking
            </Button>
            <p className="text-sm text-muted-foreground">It appears on tonight's list at once.</p>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default function TonightPage() {
  const params = new URLSearchParams(window.location.search);
  const state = params.get('state');
  const [bookings, setBookings] = useState<Booking[]>(() =>
    state === 'empty' ? [] : SAMPLE.map((b, id) => ({ ...b, id })),
  );
  const [selected, setSelected] = useState<number | null>(12);
  const [adding, setAdding] = useState(params.get('add') === '1');
  const [failed, setFailed] = useState(state === 'error');
  const loading = state === 'loading';

  const sorted = useMemo(
    () => [...bookings].sort((a, b) => minutes(a.time) - minutes(b.time) || a.id - b.id),
    [bookings],
  );
  const slots = useMemo(() => coversBySlot(bookings), [bookings]);
  const current = bookings.find((b) => b.id === selected);

  const setStatus = (id: number, status: Status) =>
    setBookings((all) => all.map((b) => (b.id === id ? { ...b, status } : b)));
  const add = (b: Omit<Booking, 'id' | 'status' | 'table'>) =>
    setBookings((all) => {
      const id = Math.max(-1, ...all.map((x) => x.id)) + 1;
      setSelected(id);
      return [...all, { ...b, id, status: 'booked', table: '' }];
    });

  const maxCovers = Math.max(SEATS + 8, ...slots.map((s) => s.covers));

  let body;
  if (loading) {
    body = (
      <div aria-busy="true">
        <p className="mb-2 text-sm text-muted-foreground">Loading tonight's bookings…</p>
        {[0, 1, 2].map((i) => (
          <div key={i} className="mb-2 h-11 rounded-md bg-muted" />
        ))}
      </div>
    );
  } else if (failed) {
    body = (
      <div role="alert" className="px-4 py-6 text-center">
        <p className="mb-3 font-semibold">Tonight's bookings could not load.</p>
        <p className="mb-3 text-muted-foreground">
          Check the connection at the host stand, then try again.
        </p>
        <Button
          variant="outline"
          className="h-11 border-input px-4"
          onClick={() => setFailed(false)}
        >
          Try again
        </Button>
      </div>
    );
  } else if (!bookings.length) {
    body = (
      <div className="px-4 py-6 text-center">
        <TileBorder className="mx-auto mb-4 max-w-40" />
        <p className="mb-3 font-semibold">No bookings for tonight yet.</p>
        <p className="mb-3 text-muted-foreground">
          Bookings appear here by half hour as they are made.
        </p>
        <Button className="h-11 px-4" onClick={() => setAdding(true)}>
          Add booking
        </Button>
      </div>
    );
  } else {
    body = (
      <>
        <p className="mb-2 text-sm text-muted-foreground">{bookings.length} bookings</p>
        <p data-swash-id="capacity-headline" className="mb-2 text-xl font-bold text-balance">
          {capacityHeadline(slots)}
        </p>
        <p className="mb-3 text-sm text-muted-foreground">
          Each half hour's bar is the covers seated in it;{' '}
          <span className="inline-flex items-center gap-1">
            <i aria-hidden="true" className="inline-block h-3.5 w-0.5 bg-foreground" /> the line is
            the {SEATS} seats
          </span>
          . Sample data.
        </p>
        {slots.map((slot) => {
          const inSlot = sorted.filter((b) => slotOf(b.time) === slot.label);
          const over = slot.covers > SEATS;
          return (
            <section
              key={slot.label}
              aria-labelledby={`slot-${slot.label}`}
              className="border-t border-border py-3"
            >
              <div className="grid grid-cols-[3.5rem_minmax(0,1fr)] items-center gap-x-3 gap-y-1 sm:grid-cols-[3.5rem_minmax(4rem,12rem)_auto]">
                <h3 id={`slot-${slot.label}`} className="text-lg font-bold tabular-nums">
                  {slot.label}
                </h3>
                <div aria-hidden="true" className="relative h-3.5 bg-chart-3">
                  <i
                    className={`absolute inset-y-0 left-0 ${over ? 'bg-chart-2' : 'bg-chart-1'}`}
                    style={{ width: `${Math.min(100, (slot.covers / maxCovers) * 100)}%` }}
                  />
                  <b
                    className="absolute -inset-y-1 w-0.5 bg-foreground"
                    style={{ left: `${(SEATS / maxCovers) * 100}%` }}
                  />
                </div>
                <span className="col-start-2 text-sm sm:col-start-auto">
                  {slot.covers} of {SEATS} seats
                  {over && <strong> · Over</strong>}
                </span>
              </div>
              {inSlot.length ? (
                <ul>
                  {inSlot.map((b) => (
                    <li
                      key={b.id}
                      className={`border-t border-border first:border-t-0 ${b.id === selected ? 'rounded-md bg-secondary' : ''}`}
                    >
                      <button
                        type="button"
                        aria-expanded={b.id === selected}
                        onClick={() => setSelected(b.id === selected ? null : b.id)}
                        className="grid w-full grid-cols-[3.5rem_minmax(0,1fr)] items-start gap-x-3 gap-y-1 px-2 py-3 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50 sm:grid-cols-[3.5rem_minmax(0,1fr)_auto]"
                      >
                        <span className="font-bold tabular-nums">{b.time}</span>
                        <span className="min-w-0">
                          <span className="font-semibold break-words">{b.name}</span> ·{' '}
                          <span className="whitespace-nowrap">party of {b.size}</span>
                          {isNext(b) && (
                            <Badge className="ml-1 h-auto bg-accent text-accent-foreground">
                              Next
                            </Badge>
                          )}
                          <span className="block text-sm text-muted-foreground">
                            {b.table ? `Table ${b.table}` : 'No table yet'}
                          </span>
                          <Note note={b.note} />
                        </span>
                        <span
                          className={`col-start-2 text-sm sm:col-start-auto ${b.status === 'arrived' || b.status === 'seated' ? 'font-semibold text-success' : 'text-muted-foreground'}`}
                        >
                          {STATUS_WORD[b.status]}
                        </span>
                      </button>
                      {b.id === selected && (
                        <div className="px-2 pb-3 pl-[4.75rem] md:hidden">
                          <p className="mb-2 text-sm text-muted-foreground">Phone {b.phone}</p>
                          <StatusActions booking={b} onStatus={(s) => setStatus(b.id, s)} />
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-muted-foreground">No new arrivals.</p>
              )}
            </section>
          );
        })}
        <p className="mt-3 text-xs text-muted-foreground">
          From tonight's bookings; a table is held for 90 minutes. Updated 19:08.
        </p>
      </>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="flex flex-wrap items-center gap-x-4 gap-y-3 bg-card px-4 py-3">
        <Wordmark />
        <div className="min-w-0 flex-1 basis-48">
          <h1 className="font-heading text-2xl font-bold">Tonight</h1>
          <p className="text-sm text-muted-foreground">
            Friday 12 December · dinner, 17:00 to 22:30 · 40 seats
          </p>
        </div>
        <Button className="h-11 px-4" onClick={() => setAdding(true)}>
          <span aria-hidden="true" className="font-bold">
            +
          </span>
          Add booking
        </Button>
      </header>
      <TileBorder />
      <main className="grid items-start gap-4 p-4 md:grid-cols-[minmax(0,3fr)_minmax(16rem,2fr)]">
        <Card className="rounded-md px-4">
          <h2 className="font-heading text-lg font-bold">Tonight by half hour</h2>
          <div aria-live="polite">{body}</div>
        </Card>
        {current && !loading && !failed && (
          <Card className="sticky top-4 hidden rounded-md md:flex" aria-label="Selected booking">
            <CardHeader>
              <CardTitle className="text-lg font-semibold">{current.name}</CardTitle>
              <p className="text-sm text-muted-foreground">{STATUS_WORD[current.status]}</p>
            </CardHeader>
            <CardContent className="grid gap-3">
              <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2">
                <dt className="text-sm text-muted-foreground">Time</dt>
                <dd className="font-bold tabular-nums">{current.time}</dd>
                <dt className="text-sm text-muted-foreground">Party</dt>
                <dd>{current.size}</dd>
                <dt className="text-sm text-muted-foreground">Table</dt>
                <dd>{current.table || 'No table yet'}</dd>
                <dt className="text-sm text-muted-foreground">Phone</dt>
                <dd>{current.phone}</dd>
              </dl>
              <Note note={current.note} />
              <StatusActions booking={current} onStatus={(s) => setStatus(current.id, s)} />
            </CardContent>
          </Card>
        )}
      </main>
      <AddBookingDialog open={adding} onOpenChange={setAdding} onAdd={add} />
    </div>
  );
}
