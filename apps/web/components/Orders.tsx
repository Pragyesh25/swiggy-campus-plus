import { useState, useEffect, useRef } from 'react';
import {
  ArrowRight,
  Check,
  ReceiptText,
  ShoppingBag,
  ChevronRight,
  Clock3,
  Truck,
} from 'lucide-react';
import { formatINR as money, type Pricing } from '@campus-plus/pricing';
import {
  dish,
  available,
  isAddon,
  type Snapshot,
  confirmBatch,
  type Batch,
  progress,
} from '@campus-plus/sim';
import { cart, change, current, get, go, offline, useApp } from '../lib/store';
import { OrderCare } from './Care';
import { Back, Modal } from './Shell';
import { Counter, Photo } from './Student';

export function Row({ label, value }: { label: string; value: number }) {
  return (
    <div className="between">
      <span>{label}</span>
      <b>{money(value)}</b>
    </div>
  );
}
export function Bill({ bill: b, feeGst }: { bill: Pricing['bill']; feeGst: number }) {
  return (
    <div className="bill">
      <h2>Bill details</h2>
      <Row label="Food subtotal" value={b.food} />
      <Row label="Restaurant packaging" value={b.packaging} />
      <Row label="Food GST" value={b.foodGst} />
      <Row label="Platform fee" value={b.fee} />
      <small>Charged once per checkout · includes {money(feeGst)} GST</small>
      {b.other > 0 && <Row label="Other charges" value={b.other} />}
      {b.credit > 0 && <Row label="Student Rewards" value={-b.credit} />}
      {b.delivery !== null && (
        <>
          <Row label="Delivery" value={b.delivery} />
          <div className="between total">
            <strong>To pay</strong>
            <b>{money(b.total)}</b>
          </div>
        </>
      )}
    </div>
  );
}
export function Comparison() {
  return (
    <>
      <h3>One fee for your whole cart</h3>
      <p>
        10% of food, from ₹10 to ₹15 including GST. Each kitchen adds its own food tax and
        packaging.
      </p>
      <p>Choose at least ₹75 of food. We check ₹0 delivery for your address before you confirm.</p>
    </>
  );
}
async function post<T>(path: string, body: unknown): Promise<T> {
  const response = await fetch('/api/' + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw Error('Quote check failed');
  return (await response.json()).data;
}
export function Checkout() {
  const a = useApp(),
    q = current(a),
    [error, setError] = useState(''),
    [receipt, setReceipt] = useState<{
      id: string;
      hash: string;
      issued: number;
      total: number;
    } | null>(null),
    [busy, setBusy] = useState(false),
    retryKey = useRef<{ id: string; hash: string; issued: number } | null>(null),
    lock = useRef(false);
  async function check(confirming: boolean) {
    if (!q?.pricing.eligible || lock.current) return;
    lock.current = true;
    setBusy(true);
    setError('');
    const c = cart(a);
    try {
      if (!confirming) {
        const checked = offline() ? q : await post<Batch>('review', { cart: c });
        if (checked.hash !== q.hash || checked.total !== q.total) throw Error();
        if (
          !retryKey.current ||
          retryKey.current.hash !== q.hash ||
          Date.now() - retryKey.current.issued > 120000
        )
          retryKey.current = {
            id:
              'CP-' +
              Array.from(crypto.getRandomValues(new Uint32Array(4)), (x) =>
                x.toString(16).padStart(8, '0'),
              ).join(''),
            issued: Date.now(),
            hash: q.hash,
          };
        setReceipt({ ...retryKey.current, total: q.total });
      } else if (receipt) {
        const r = { ...receipt, cart: c, speed: a.speed };
        const orders = offline()
          ? confirmBatch(r)
          : await post<Snapshot[]>('review', { ...r, confirm: true });
        if (
          orders.length !== q.tickets.length ||
          orders.some((o, i) => o.quote.hash !== q.tickets[i]?.hash) ||
          current(get())?.hash !== receipt.hash
        )
          throw Error();
        change({
          lines: [],
          orders: [
            ...orders,
            ...get().orders.filter((o) => !orders.some((t) => t.id === o.id)),
          ].slice(0, 40),
        });
        setReceipt(null);
        go(orders.length === 1 ? '/order/' + orders[0]!.id : '/order');
      }
    } catch {
      setError(
        'Confirmation failed or your quote expired. Check your connection and review the current total before trying again.',
      );
      setReceipt(null);
    } finally {
      setBusy(false);
      lock.current = false;
    }
  }
  if (!q) {
    const valid = a.lines.filter((l) => {
      const m = dish(l.id);
      return m && available(m, a.minute) && !a.soldOut.includes(l.id);
    });
    const keep = valid.filter(
      (l) =>
        !isAddon(l.id) ||
        valid.some((k) => !isAddon(k.id) && dish(k.id)?.restaurantId === dish(l.id)?.restaurantId),
    );
    return (
      <div className="narrow">
        <Back />
        <div className="panel empty">
          <ShoppingBag />
          <h2>{a.lines.length ? 'Cart unavailable' : 'Your cart is empty'}</h2>
          <p>
            {a.lines.length
              ? 'The delivery point or time has changed. Restore the previous setting or clear these items.'
              : 'Choose a dish to see the complete bill.'}
          </p>
          {!!keep.length && keep.length < a.lines.length && (
            <button className="switcher" onClick={() => change({ lines: keep })}>
              Remove unavailable items
            </button>
          )}
          {!!a.lines.length && (
            <button className="back" onClick={() => change({ lines: [] })}>
              Clear unavailable cart
            </button>
          )}
          <button className="primary" onClick={() => go('/')}>
            Find a meal
          </button>
        </div>
      </div>
    );
  }
  return (
    <>
      <Back text="Back to menu" path={'/menu/' + q.tickets[0]!.shopId} />
      <h1>Review your order</h1>
      <div className="split">
        <div className="stack">
          {q.tickets.map((t) => (
            <section className="panel" key={t.shopId}>
              <div className="between">
                <h2>{t.shop}</h2>
                <button className="accent" onClick={() => go('/menu/' + t.shopId)}>
                  Add items
                </button>
              </div>
              <small>
                {t.trip.km} km · {t.trip.eta} min
              </small>
              {t.lines.map((l) => (
                <div key={l.id + Number(l.extra)} className="orderline">
                  {l.id.includes('~') ? (
                    <span className="sideMarker">Side</span>
                  ) : (
                    <Photo id={l.id} />
                  )}
                  <div>
                    <b>{l.name}</b>
                    {!l.inStock && <small>Currently unavailable</small>}
                    <small>
                      {money(l.food)} · {money(l.pack)} packaging
                    </small>
                  </div>
                  <Counter l={l} />
                </div>
              ))}
              <small>
                Food GST {money(t.invoice.foodGst)} · Packing {money(t.invoice.packaging)}
              </small>
              {(!t.trip.local || !t.trip.serviceable) && (
                <p className="notice">Outside this kitchen’s Campus+ area</p>
              )}
            </section>
          ))}
          <button className="accent" onClick={() => go('/')}>
            Add from another kitchen <ArrowRight />
          </button>

          <button className="back" onClick={() => change({ lines: [] })}>
            Clear cart
          </button>
        </div>
        <section className="panel">
          <button className="accent" onClick={() => go('/access')}>
            {a.block} · Change
          </button>
          {q.pricing.eligible ? (
            <>
              <Bill bill={q.pricing.bill} feeGst={q.pricing.feeGst} />
              {error && (
                <p role="alert" className="notice">
                  {error}
                </p>
              )}
              <button disabled={busy} className="primary full" onClick={() => check(false)}>
                {busy ? 'Checking…' : 'Review & confirm'} <ArrowRight />
              </button>
              <small>Simulated checkout · no payment will be taken.</small>
            </>
          ) : (
            <>
              <h2>Update your cart</h2>
              <p className="notice" role="status">
                {q.pricing.reason === 'stock'
                  ? 'Remove unavailable items to continue.'
                  : q.pricing.reason === 'minimum'
                    ? 'Choose at least ₹75 of food.'
                    : 'Campus+ delivery isn’t available for this combination at your location.'}
              </p>
              <div className="bill">
                <Row label="Food subtotal" value={q.pricing.bill.food} />
              </div>
              {q.tickets.length > 1 && <p>Keep one kitchen or choose a different combination.</p>}
              {q.tickets.length > 1 &&
                q.tickets.map((t) => (
                  <button
                    className="switcher"
                    key={t.shopId}
                    onClick={() =>
                      change({ lines: t.lines.map(({ id, qty, extra }) => ({ id, qty, extra })) })
                    }
                  >
                    Keep only {t.shop}
                    <ArrowRight />
                  </button>
                ))}
              <button className="primary full" onClick={() => go('/')}>
                Browse other meals
              </button>
            </>
          )}
        </section>
      </div>
      {receipt && (
        <Modal title="Confirm demo order" close={() => !busy && setReceipt(null)}>
          <p>
            {q.tickets.map((t) => t.shop).join(' + ')} to {a.block}
          </p>
          <div className="between total">
            <b>Demo payment</b>
            <b>{money(receipt.total)}</b>
          </div>
          {receipt.hash !== q.hash && (
            <p>Quote changed to {money(q.total)}. Close and review again.</p>
          )}
          <p>Price held for two minutes. No payment will be taken.</p>
          <button
            disabled={busy || receipt.hash !== q.hash}
            className="primary full"
            onClick={() => check(true)}
          >
            Confirm simulated order <Check />
          </button>
          <button className="back" disabled={busy} onClick={() => setReceipt(null)}>
            Edit cart
          </button>
        </Modal>
      )}
    </>
  );
}
function status(o: Snapshot) {
  return progress(o.created, o.quote.trip.eta, o.speed, Date.now(), o.cancelled);
}
export function Orders({ id }: { id?: string }) {
  const a = useApp(),
    o = a.orders.find((x) => x.id === id);
  const [, tick] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => tick((v) => v + 1), 1000);
    let stream: EventSource | undefined;
    if (o && !offline() && status(o).remaining) {
      stream = new EventSource(
        '/api/order/' +
          o.id +
          '/events?start=' +
          o.created +
          '&eta=' +
          o.quote.trip.eta +
          '&speed=' +
          o.speed,
      );
      stream.onmessage = (e) => {
        tick((v) => v + 1);
        if (!JSON.parse(e.data).remaining) stream?.close();
      };
      stream.onerror = () => stream?.close();
    }
    return () => {
      clearInterval(timer);
      stream?.close();
    };
  }, [o]);
  if (!o)
    return (
      <div className="narrow">
        <Back />
        <h1>My orders</h1>
        {!a.orders.length ? (
          <div className="panel empty">
            <ReceiptText />
            <h2>No demo orders yet</h2>
            <p>Confirmed orders will appear here on this device.</p>
            <button className="primary" onClick={() => go('/')}>
              Browse meals
            </button>
          </div>
        ) : (
          <>
            {a.orders[0]!.quote.checkout.count > 1 && (
              <div className="tint">
                <h3>Latest checkout · {money(a.orders[0]!.quote.checkout.total)}</h3>
                <p>
                  One payment, {a.orders[0]!.quote.checkout.count} kitchen tickets. Track each
                  delivery below.
                </p>
              </div>
            )}
            {a.orders.map((x) => (
              <button
                key={x.id}
                className="panel between full"
                onClick={() => go('/order/' + x.id)}
              >
                <span>
                  {x.quote.shop}
                  <small>
                    {x.cancelled
                      ? 'Cancelled'
                      : status(x).state === 'delivered'
                        ? 'Delivered'
                        : 'In progress'}
                    {x.rating ? ' · Rated ' + x.rating.food + '/5' : ''}
                    {x.cases?.[0] ? ' · Help request' : ''} ·{' '}
                    {new Date(x.created).toLocaleString('en-IN')}
                  </small>
                </span>
                {money(x.quote.paid)}
                <ChevronRight />
              </button>
            ))}
          </>
        )}
      </div>
    );
  const q = o.quote,
    s = status(o);
  const cancellable = ['placed', 'preparing'].includes(s.state);
  return (
    <>
      <Back text="All orders" path="/order" />
      <div className="split">
        <section className="panel">
          <div className="eyebrow">Demo order · {o.id.slice(0, 8) + o.id.slice(-2)}</div>
          <h1>{o.cancelled ? 'Order cancelled' : s.remaining ? 'Order confirmed' : 'Delivered'}</h1>
          <p>
            {q.shop} to {q.block}
          </p>
          <div className="row wraprow">
            <span className="tag">
              <Truck />
              {q.trip.km} km · {q.trip.eta} min ETA
            </span>
            <span className="tag">
              <Clock3 />
              {s.remaining ? o.speed + '× demo · ' + s.remaining + 's left' : 'Simulated order'}
            </span>
          </div>
          <div className="timeline">
            {s.timeline.map((t) => (
              <div className={t.active ? 'now' : t.completed ? 'done' : ''} key={t.state}>
                <i>{t.completed ? <Check /> : null}</i>
                <b>{t.label}</b>
                <small>{t.detail}</small>
              </div>
            ))}
          </div>
          <OrderCare o={o} delivered={s.state === 'delivered'} cancellable={cancellable} />
          <button className="primary full" onClick={() => go('/')}>
            Back to Campus Local
          </button>
        </section>
        <section className="panel">
          {q.lines.map((l) => (
            <p key={l.id + Number(l.extra)}>
              {l.qty} × {l.name}
            </p>
          ))}
          {q.checkout.count > 1 && (
            <div className="tint">
              <h3>This kitchen · {money(q.paid)}</h3>
              <small>
                Includes {money(q.feeShare)} of the shared fee. The full checkout covers{' '}
                {q.checkout.count} kitchens.
              </small>
            </div>
          )}
          <Bill bill={q.checkout} feeGst={q.checkout.feeGst} />
          {o.refundLog?.length ? (
            <details>
              <summary>Refund activity</summary>
              {o.refundLog.map((e, i) => (
                <small key={i}>
                  {new Date(e.when).toLocaleString('en-IN')} · {e.status} · {money(e.amount)}
                </small>
              ))}
            </details>
          ) : null}
          <p>Simulation only. No money was collected.</p>
        </section>
      </div>
    </>
  );
}
