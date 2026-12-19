import { useState } from 'react';
import { Star, Headphones, ChevronRight } from 'lucide-react';
import { formatINR as money } from '@campus-plus/pricing';
import {
  rate,
  remaining,
  openCase,
  reasons,
  respond,
  cancelTicket,
  type Snapshot,
  type Ticket,
} from '@campus-plus/sim';
import { useApp, change, get, go } from '../lib/store';
import { Modal, Back } from './Shell';
function update(o: Snapshot, fn: (v: Snapshot) => Snapshot) {
  const orders = get().orders;
  const latest = orders.find((a) => a.id === o.id);
  if (!latest) throw Error('Open your order again.');
  const next = fn(latest);
  change({ orders: orders.map((a) => (a.id === o.id ? next : a)) });
}
const label = {
  open: 'In review',
  approved: 'Refund processing',
  declined: 'Refund declined',
  refunded: 'Refund completed',
  resolved: 'Resolved',
};
const date = (t: number) =>
  new Date(t).toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
    timeZone: 'Asia/Kolkata',
  });
function Stars({ name, value, set }: { name: string; value: number; set: (v: number) => void }) {
  return (
    <fieldset className="stars">
      <legend>{name}</legend>
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          aria-label={name + ' ' + n + ' of 5'}
          aria-pressed={value === n}
          onClick={() => set(n)}
        >
          <Star fill={n <= value ? '#fa7b09' : 'none'} color={n <= value ? '#c75a00' : '#737783'} />
        </button>
      ))}
      <strong>{value ? value + '/5' : ''}</strong>
    </fieldset>
  );
}
function Text({ name, value, set }: { name: string; value: string; set: (v: string) => void }) {
  return (
    <label>
      {name}
      <textarea maxLength={400} rows={3} value={value} onChange={(e) => set(e.target.value)} />
      <small>Saved on this device. Leave out personal details.</small>
    </label>
  );
}
function Thread({ o, t, staff = false }: { o: Snapshot; t: Ticket; staff?: boolean }) {
  const [msg, type] = useState(''),
    [err, fail] = useState('');
  const send = (action: Parameters<typeof respond>[4]) => {
    try {
      update(o, (v) => respond(v, t.id, staff ? 'Care' : 'Student', msg, action));
      type('');
      fail('');
    } catch (e) {
      fail((e as Error).message);
    }
  };
  return (
    <section className="case">
      <small>
        #{t.id} · {label[t.state]}
      </small>
      <h3>{t.reason}</h3>
      {t.item && <small>{o.quote.lines.find((l) => l.id === t.item)?.name}</small>}
      {!!t.amount && <b>{money(t.amount)} requested</b>}
      {t.messages.map((m, i) => (
        <div className={'bubble ' + (m.by === 'Care' ? 'agent' : '')} key={i}>
          <small>
            {m.by} · {date(m.when)}
          </small>
          {m.text}
        </div>
      ))}
      {t.state === 'open' && (
        <>
          <Text
            name={staff ? 'Reply or explain your decision' : 'Add a message'}
            value={msg}
            set={type}
          />
          {err && <p role="alert">{err}</p>}
          <div className="row wraprow">
            <button disabled={!msg.trim()} className="chip" onClick={() => send('reply')}>
              Send reply
            </button>
            {staff &&
              (t.amount ? (
                <>
                  <button
                    disabled={!msg.trim()}
                    className="chip on"
                    onClick={() => send('approved')}
                  >
                    Approve refund
                  </button>
                  <button className="chip" disabled={!msg.trim()} onClick={() => send('declined')}>
                    Decline refund
                  </button>
                </>
              ) : (
                <button className="chip on" disabled={!msg.trim()} onClick={() => send('resolved')}>
                  Resolve case
                </button>
              ))}
          </div>
        </>
      )}
      {t.state === 'approved' && (
        <p role="status">Returning {money(t.amount)} to the demo payment method…</p>
      )}
      {t.state === 'refunded' && (
        <p className="green">Returned {money(t.amount)} to the demo payment method.</p>
      )}
    </section>
  );
}
export function OrderCare({
  o,
  delivered,
  cancellable,
}: {
  o: Snapshot;
  delivered: boolean;
  cancellable: boolean;
}) {
  const [view, show] = useState(''),
    [food, setFood] = useState(o.rating?.food ?? 0),
    [delivery, setDelivery] = useState(o.rating?.delivery ?? 0),
    [note, write] = useState(o.rating?.note ?? '');
  const [reason, setReason] = useState(''),
    [item, pick] = useState(''),
    [message, type] = useState(''),
    [kind, setKind] = useState('help'),
    [input, enter] = useState(''),
    [error, fail] = useState('');
  const q = o.quote,
    left = remaining(o),
    paid = q.paid - left;
  const amount =
    kind === 'help'
      ? 0
      : kind === 'full'
        ? left
        : /^\d{1,6}(\.\d{1,2})?$/.test(input)
          ? Math.round(Number(input) * 100)
          : 0;
  const invalid = kind !== 'help' && (amount <= 0 || amount > left);
  const ticket = o.cases?.[0],
    active = ticket && ['open', 'approved'].includes(ticket.state);
  function submit(fn: (v: Snapshot) => Snapshot, next = '') {
    try {
      update(o, fn);
      show(next);
      fail('');
      type('');
      setReason('');
      pick('');
      enter('');
      setKind('help');
    } catch (e) {
      fail((e as Error).message);
    }
  }
  return (
    <section className="orderCare">
      {delivered &&
        (o.rating ? (
          <>
            <h3>Your review</h3>
            <p>
              Food {o.rating.food}/5 · Delivery {o.rating.delivery}/5
            </p>
            {o.rating.note && <p className="reviewNote">{o.rating.note}</p>}
            <button className="accent" onClick={() => show('rate')}>
              Edit review
            </button>
          </>
        ) : (
          <button className="switcher" onClick={() => show('rate')}>
            <Star />
            Rate your order
            <ChevronRight />
          </button>
        ))}
      {paid > 0 && (
        <div className="tint">
          <b>Refunded · {money(paid)}</b>
          <small>Demo payment · {money(left)} remaining on this ticket</small>
        </div>
      )}
      {ticket && (
        <button className="switcher" onClick={() => show('cases')}>
          #{ticket.id} · {label[ticket.state]}
          <ChevronRight />
        </button>
      )}
      <button className="switcher" onClick={() => show('help')}>
        <Headphones />
        Help &amp; refunds
        <ChevronRight />
      </button>
      {cancellable && (
        <button className="back" onClick={() => show('cancel')}>
          Cancel order
        </button>
      )}
      {view && (
        <Modal
          title={
            view === 'rate'
              ? 'Rate your order'
              : view === 'cancel'
                ? 'Cancel this order?'
                : view === 'cases'
                  ? 'Your requests'
                  : view === 'form'
                    ? 'Report an issue'
                    : 'Customer care'
          }
          close={() => {
            show('');
            fail('');
          }}
        >
          <small>
            {q.shop} · {money(q.paid)} · Simulated
          </small>
          {view === 'cancel' && (
            <>
              <p>
                We’ll return {money(left)} to the demo payment method. Other kitchens stay
                unchanged.
              </p>
              <button
                className="primary full"
                disabled={!cancellable}
                onClick={() => submit((v) => cancelTicket(v))}
              >
                Confirm cancellation
              </button>
              {!cancellable && <p>Already picked up. Contact customer care for help.</p>}
              <button className="back" onClick={() => show('')}>
                Keep order
              </button>
            </>
          )}
          {view === 'rate' && (
            <>
              <Stars name="Food" value={food} set={setFood} />
              <Stars name="Delivery" value={delivery} set={setDelivery} />
              <Text name="Write a review (optional)" value={note} set={write} />
              <button
                className="primary full"
                disabled={!food || !delivery}
                onClick={() => submit((v) => rate(v, food, delivery, note))}
              >
                {o.rating ? 'Save changes' : 'Submit review'}
              </button>
            </>
          )}
          {view === 'help' && (
            <>
              <p>Get help with this kitchen’s delivery or bill.</p>
              <details>
                <summary>How is my bill split?</summary>
                <p>
                  Food, GST and packing belong to this kitchen. Its share of the checkout fee is{' '}
                  {money(q.feeShare)}. Your total platform fee was {money(q.checkout.fee)}.
                </p>
              </details>
              <details>
                <summary>How do refunds work?</summary>
                <p>
                  Cancel before pickup for a full ticket refund. After delivery, request all or part
                  of the remaining amount. Follow the decision in Your requests.
                </p>
              </details>
              {ticket && (
                <button className="switcher" onClick={() => show('cases')}>
                  Your requests · {label[ticket.state]}
                  <ChevronRight />
                </button>
              )}
              {!active && (
                <button className="primary full" onClick={() => show('form')}>
                  Report an issue
                </button>
              )}
              <small>Simulated support · No messages or money leave this device.</small>
            </>
          )}
          {view === 'form' && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!invalid) submit((v) => openCase(v, reason, item, message, amount), 'cases');
              }}
            >
              <label>
                Issue
                <select required value={reason} onChange={(e) => setReason(e.target.value)}>
                  <option value="">Choose a topic</option>
                  {reasons.map((r) => (
                    <option key={r}>{r}</option>
                  ))}
                </select>
              </label>
              <label>
                Affected item
                <select value={item} onChange={(e) => pick(e.target.value)}>
                  <option value="">Whole kitchen order</option>
                  {q.lines.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.qty} × {l.name}
                    </option>
                  ))}
                </select>
              </label>
              <Text name="What happened?" value={message} set={type} />
              {delivered && left > 0 && (
                <label>
                  How can we help?
                  <select value={kind} onChange={(e) => setKind(e.target.value)}>
                    <option value="help">Contact support</option>
                    <option value="partial">Partial refund</option>
                    <option value="full">Refund remaining {money(left)}</option>
                  </select>
                </label>
              )}
              {kind === 'partial' && (
                <label>
                  Amount in rupees
                  <input
                    type="text"
                    inputMode="decimal"
                    maxLength={9}
                    value={input}
                    onChange={(e) => enter(e.target.value)}
                  />
                  <small>Up to {money(left)} · two decimal places</small>
                  {input && invalid && (
                    <span role="alert">Enter an amount within the available balance.</span>
                  )}
                </label>
              )}
              <button className="primary full" disabled={!message.trim() || !reason || invalid}>
                Submit request
              </button>
            </form>
          )}
          {view === 'cases' && (
            <>
              {o.cases?.map((t) => (
                <Thread o={o} t={t} key={t.id} />
              ))}
              {active && (
                <small className="careHint">
                  Demo · Open Dashboards → Customer care to handle this request.
                </small>
              )}
              {!active && (
                <button className="back" onClick={() => show('form')}>
                  New request
                </button>
              )}
            </>
          )}
          {error && <p role="alert">{error}</p>}
        </Modal>
      )}
    </section>
  );
}
export function CareDesk() {
  const orders = useApp().orders;
  const cases = orders
    .flatMap((o) => o.cases?.map((t) => ({ o, t })) ?? [])
    .sort(
      (a, b) =>
        Number(b.t.state === 'open') - Number(a.t.state === 'open') ||
        b.t.messages[0]!.when - a.t.messages[0]!.when,
    );
  return (
    <div className="narrow wide">
      <Back />
      <div className="eyebrow">Support desk · Simulated</div>
      <h1>Customer care</h1>
      {cases.length === 0 ? (
        <div className="panel">
          <h2>No support requests yet</h2>
          <p>Open an order and choose Help &amp; refunds to create a request.</p>
          <button className="accent" onClick={() => go('/order')}>
            Go to orders →
          </button>
        </div>
      ) : (
        cases.map(({ o, t }) => (
          <section key={o.id + t.id} className="panel">
            <h2>{o.quote.shop}</h2>
            <small>
              Kitchen ticket {money(o.quote.paid)} · Remaining {money(remaining(o))}
            </small>
            <Thread o={o} t={t} staff />
            <button className="back" onClick={() => go('/order/' + o.id)}>
              View student order →
            </button>
          </section>
        ))
      )}
    </div>
  );
}
