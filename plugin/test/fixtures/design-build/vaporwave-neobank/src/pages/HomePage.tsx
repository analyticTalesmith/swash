/*
 * Knowledge used: medium `app`, aesthetic `vaporwave` (themed), sector `finance`, ux `send-money-flow`.
 * Colour reason: no brand colour yet, so the aesthetic's colour character leads (pink and cyan on dusk violet,
 * old-OS lilac-grey and teal in the window frame); balances, transactions and the send-money form stay plain ink
 * on steady surfaces, as finance asks.
 * Protected zones (finance): the balance figure, transaction rows, the send-money form and its review, errors.
 * Expressive zones: the header's sunset horizon and wordmark, the window around the balance, the empty state.
 */
import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { DesktopWindow } from '@/components/DesktopWindow';
import { SunsetHorizon } from '@/components/SunsetHorizon';
import { WideText } from '@/components/WideText';

type Transaction = { id: string; date: string; description: string; cents: number };

const BALANCE_CENTS = 418256;
const PENDING_CENTS = 12000;

const TRANSACTIONS: Transaction[] = [
  { id: 't1', date: '12 Dec', description: 'Corner Café', cents: -640 },
  { id: 't2', date: '11 Dec', description: 'Salary from Northwind Logistics', cents: 245000 },
  {
    id: 't3',
    date: '10 Dec',
    description: 'Transfer from Anastasia Konstantinopoulou-Whitfield',
    cents: 7500,
  },
  { id: 't4', date: '9 Dec', description: 'Rent to Maple Court Apartments', cents: -142500 },
  { id: 't5', date: '8 Dec', description: 'Metro card top-up', cents: -4000 },
  { id: 't6', date: '7 Dec', description: 'Groceries at Fresh Market', cents: -8420 },
];

const PAYEES = ['Jordan Lee', 'Priya Raman', 'Anastasia Konstantinopoulou-Whitfield'];

const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
const formatCents = (cents: number) => money.format(Math.abs(cents) / 100);

// The page's data states can be previewed with ?state=empty|loading|error; the full case is the default.
type ListState = 'full' | 'empty' | 'loading' | 'error';
const listState = (): ListState => {
  const state = new URLSearchParams(window.location.search).get('state');
  return state === 'empty' || state === 'loading' || state === 'error' ? state : 'full';
};

const NAV = ['Home', 'Payments', 'Cards', 'Help'];

export function HomePage() {
  const [sending, setSending] = useState(false);
  const state = listState();

  return (
    <div className="min-h-svh pb-20 md:pb-0">
      <SunsetHorizon>
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4">
          <WideText text="GALLERIA" className="text-lg" />
          <nav aria-label="Main" className="hidden md:block">
            <ul className="flex gap-1">
              {NAV.map((item) => (
                <li key={item}>
                  <a
                    href="#"
                    aria-current={item === 'Home' ? 'page' : undefined}
                    className="hover:bg-foreground/10 aria-[current=page]:bg-foreground/15 inline-flex min-h-11 items-center rounded-md px-3 text-sm font-medium"
                  >
                    {item}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </div>
        <div className="mx-auto mt-10 max-w-5xl">
          <p className="text-sm">Friday, 12 December</p>
          <h1 className="font-display mt-1 text-3xl">Good evening, Anastasia</h1>
        </div>
      </SunsetHorizon>

      <main className="relative mx-auto -mt-16 grid max-w-5xl gap-6 px-4 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] md:px-8">
        <DesktopWindow title="Everyday account" className="self-start">
          <p className="text-sm">Available balance</p>
          <p className="mt-1 text-3xl font-semibold tabular-nums">{formatCents(BALANCE_CENTS)}</p>
          <p className="mt-1 text-sm">Includes {formatCents(PENDING_CENTS)} pending</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button size="lg" className="min-h-11 px-4" onClick={() => setSending(true)}>
              Send money
            </Button>
            <Button size="lg" variant="secondary" className="min-h-11 px-4">
              Add money
            </Button>
          </div>
        </DesktopWindow>

        <Card>
          <CardHeader>
            <CardTitle>
              <h2>Recent transactions</h2>
            </CardTitle>
            <CardDescription>Newest first</CardDescription>
          </CardHeader>
          <CardContent>
            <TransactionList state={state} />
          </CardContent>
        </Card>
      </main>

      <nav aria-label="Main" className="bg-card fixed inset-x-0 bottom-0 border-t md:hidden">
        <ul className="grid grid-cols-4">
          {NAV.map((item) => (
            <li key={item}>
              <a
                href="#"
                aria-current={item === 'Home' ? 'page' : undefined}
                className="aria-[current=page]:text-primary flex min-h-14 items-center justify-center text-sm font-medium aria-[current=page]:underline aria-[current=page]:underline-offset-4"
              >
                {item}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <SendMoneyDialog open={sending} onOpenChange={setSending} />
    </div>
  );
}

function TransactionList({ state }: { state: ListState }) {
  if (state === 'loading') {
    return (
      <div aria-busy="true" aria-live="polite" className="grid gap-3">
        <span className="sr-only">Loading transactions</span>
        {[0, 1, 2, 3].map((row) => (
          <div
            key={row}
            className="bg-muted h-10 animate-pulse rounded-md motion-reduce:animate-none"
          />
        ))}
      </div>
    );
  }
  if (state === 'error') {
    return (
      <div role="alert" className="grid gap-3">
        <p className="text-destructive font-medium">We couldn't load your transactions.</p>
        <p className="text-muted-foreground text-sm">
          Your balance is up to date. Check your connection and try again.
        </p>
        <Button variant="outline" className="min-h-11 w-fit px-4">
          Try again
        </Button>
      </div>
    );
  }
  if (state === 'empty') {
    return (
      <div className="grid justify-items-start gap-2 py-4">
        <WideText text="QUIET MALL" className="text-muted-foreground text-sm" />
        <p className="font-medium">No transactions yet</p>
        <p className="text-muted-foreground text-sm">
          Money you send, spend or receive will show here, newest first.
        </p>
      </div>
    );
  }
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Transaction</TableHead>
          <TableHead className="text-right">Amount</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {TRANSACTIONS.map((t) => (
          <TableRow key={t.id}>
            <TableCell className="py-3 whitespace-normal">
              <span className="block font-medium">{t.description}</span>
              <span className="text-muted-foreground text-sm">{t.date}</span>
            </TableCell>
            <TableCell className="py-3 text-right align-top tabular-nums">
              <span className="block font-medium">
                {t.cents > 0 ? '+' : '−'}
                {formatCents(t.cents)}
              </span>
              {t.cents > 0 && (
                // The library's badge is a fixed 20px tall, a pixel short of its own text; let it grow.
                <Badge variant="secondary" className="h-auto">
                  Money in
                </Badge>
              )}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

type Step = 'amount' | 'review' | 'sending' | 'sent';

function SendMoneyDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [step, setStep] = useState<Step>('amount');
  const [amount, setAmount] = useState('');
  const [payee, setPayee] = useState(PAYEES[0]);
  const [error, setError] = useState('');

  const cents = Math.round(Number(amount) * 100);

  const review = () => {
    if (!amount || !Number.isFinite(cents) || cents <= 0)
      return setError('Enter an amount to send.');
    if (cents > BALANCE_CENTS)
      return setError(`That's more than your available balance of ${formatCents(BALANCE_CENTS)}.`);
    setError('');
    setStep('review');
  };

  const send = () => {
    setStep('sending');
    window.setTimeout(() => setStep('sent'), 1200);
  };

  const close = (next: boolean) => {
    onOpenChange(next);
    if (!next) {
      setStep('amount');
      setAmount('');
      setError('');
    }
  };

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent>
        {step === 'amount' && (
          <>
            <DialogHeader>
              <DialogTitle>Send money</DialogTitle>
              <DialogDescription>
                Available: {formatCents(BALANCE_CENTS)}. Sending to another Galleria account is
                free.
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-2">
              <label htmlFor="amount" className="text-sm font-medium">
                Amount (USD)
              </label>
              <Input
                id="amount"
                inputMode="decimal"
                autoComplete="off"
                placeholder="0.00"
                value={amount}
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? 'amount-error' : undefined}
                onChange={(e) => setAmount(e.target.value)}
                className="h-12 text-2xl tabular-nums"
              />
              {error && (
                <p id="amount-error" className="text-destructive text-sm">
                  {error}
                </p>
              )}
            </div>
            <fieldset className="grid gap-2">
              <legend className="mb-2 text-sm font-medium">To</legend>
              {PAYEES.map((name) => (
                <label
                  key={name}
                  className="has-checked:border-ring border-input flex min-h-11 items-center gap-3 rounded-md border px-3 py-2 text-sm"
                >
                  <input
                    type="radio"
                    name="payee"
                    value={name}
                    checked={payee === name}
                    onChange={() => setPayee(name)}
                    className="accent-primary size-6"
                  />
                  <span className="min-w-0 break-words">{name}</span>
                </label>
              ))}
            </fieldset>
            <DialogFooter>
              <Button className="min-h-11 px-4" onClick={review}>
                Review
              </Button>
            </DialogFooter>
          </>
        )}
        {step === 'review' && (
          <>
            <DialogHeader>
              <DialogTitle>Check before you send</DialogTitle>
              <DialogDescription>Nothing has been sent yet.</DialogDescription>
            </DialogHeader>
            <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2 text-sm">
              <dt className="text-muted-foreground">To</dt>
              <dd className="break-words">{payee}</dd>
              <dt className="text-muted-foreground">They receive</dt>
              <dd className="tabular-nums">{formatCents(cents)}</dd>
              <dt className="text-muted-foreground">Fee</dt>
              <dd className="tabular-nums">{formatCents(0)}</dd>
              <dt className="text-muted-foreground">Arrives</dt>
              <dd>Instantly</dd>
            </dl>
            <DialogFooter>
              <Button variant="outline" className="min-h-11 px-4" onClick={() => setStep('amount')}>
                Change
              </Button>
              <Button className="min-h-11 px-4" onClick={send}>
                Send {formatCents(cents)}
              </Button>
            </DialogFooter>
          </>
        )}
        {step === 'sending' && (
          <DialogHeader aria-live="polite">
            <DialogTitle>Sending…</DialogTitle>
            <DialogDescription>Keep this open; it takes a moment.</DialogDescription>
          </DialogHeader>
        )}
        {step === 'sent' && (
          <>
            <DialogHeader aria-live="polite">
              <DialogTitle>Sent</DialogTitle>
              <DialogDescription>
                {formatCents(cents)} to {payee}. Reference GAL-48213.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button className="min-h-11 px-4" onClick={() => close(false)}>
                Done
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
