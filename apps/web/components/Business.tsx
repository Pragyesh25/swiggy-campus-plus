import { useState } from 'react';
import { formatINR as money } from '@campus-plus/pricing';
import { reference, merchant } from '@campus-plus/finance';
import { SEED_RESTAURANTS, SEED_MENU_ITEMS, available, isAddon } from '@campus-plus/sim';
import { change, go, offline, time, useApp } from '../lib/store';
import { Back, Toggle } from './Shell';
import { Bill, Row } from './Orders';

export function MerchantView() {
  const a = useApp(),
    shops = SEED_RESTAURANTS.filter((k) => k.isCampusPlus);
  const [key, select] = useState(a.orders[0]?.quote.shopId ?? shops[0]!.id);
  const items = SEED_MENU_ITEMS.filter((i) => i.restaurantId === key);
  const orders = a.orders.filter((o) => o.quote.shopId === key && !o.cancelled);
  const reviews = orders.flatMap((o) => (o.rating ? [o.rating] : []));
  const sales = orders.reduce((n, o) => n + o.quote.invoice.food, 0);
  const payout = orders.reduce((n, o) => n + o.quote.invoice.settlement, 0);
  return (
    <>
      <Back />
      <div className="eyebrow">Merchant dashboard · Simulated</div>
      <h1>Kitchen overview</h1>
      <div className="split equal">
        <div className="stack">
          <section className="panel bill">
            <label>
              Kitchen
              <select value={key} onChange={(e) => select(e.target.value)}>
                {shops.map((k) => (
                  <option key={k.id} value={k.id}>
                    {k.name}
                  </option>
                ))}
              </select>
            </label>
            <h2>Orders on this device</h2>
            <div className="between">
              Active and completed<b>{orders.length}</b>
            </div>
            <Row label="Food sales" value={sales} />
            <Row label="Estimated settlement" value={payout} />
            <small>Before refund adjustments and kitchen costs</small>
            {orders.length ? (
              orders.map((o) => (
                <button key={o.id} className="switcher" onClick={() => go('/order/' + o.id)}>
                  <span>
                    {o.quote.lines.map((l) => l.qty + ' × ' + l.name).join(', ')}
                    <small>{o.refundStatus ? 'Refund ' + o.refundStatus : 'View ticket'}</small>
                  </span>
                  {money(o.quote.invoice.settlement)}
                </button>
              ))
            ) : (
              <p>Confirm a demo order from this kitchen to see the ticket here.</p>
            )}
          </section>
          {reviews.length > 0 && (
            <section className="panel">
              <h2>Student reviews</h2>
              <p>
                Food · {(reviews.reduce((a, r) => a + r.food, 0) / reviews.length).toFixed(1)} / 5
                from {reviews.length} simulated {reviews.length === 1 ? 'review' : 'reviews'}
              </p>
              {reviews.map((r, i) => (
                <div key={i} className="bubble reviewNote">
                  <b>{r.food}/5</b> {r.note}
                </div>
              ))}
            </section>
          )}
          <section className="panel">
            <div className="eyebrow">Illustrative settlement</div>
            <h2>What reaches the kitchen?</h2>
            <Settlement food={10000} pack={500} />
            <button className="accent" onClick={() => go('/ops')}>
              View order economics →
            </button>
          </section>
        </div>
        <section className="panel">
          <div className="eyebrow">{time(a.minute)}</div>
          <h2>Menu availability</h2>
          <p>Update stock for the simulated storefront.</p>
          {items.map((m) => (
            <div className="stock" key={m.id}>
              <Toggle
                active={!a.soldOut.includes(m.id)}
                click={() =>
                  change({
                    soldOut: a.soldOut.includes(m.id)
                      ? a.soldOut.filter((id) => id !== m.id)
                      : [...a.soldOut, m.id],
                  })
                }
              >
                <span>
                  {m.name}
                  <small>
                    {money(m.pricePaise)}
                    {isAddon(m.id) ? ' · Side' : ''} ·{' '}
                    {a.soldOut.includes(m.id)
                      ? 'Sold out'
                      : available(m, a.minute)
                        ? 'In stock'
                        : 'Outside menu hours'}
                  </small>
                </span>
              </Toggle>
            </div>
          ))}
        </section>
      </div>
    </>
  );
}
function Settlement({ food, pack }: { food: number; pack: number }) {
  const m = merchant({ food, pack });
  return (
    <div className="bill">
      <Row label="Food" value={food} />
      <Row label="Packing" value={pack} />
      <Row label="Commission" value={-m.commission} />
      <Row label="GST on commission" value={-m.commissionGst} />
      <div className="total between">
        <strong>Merchant settlement</strong>
        <b>{money(m.settlement)}</b>
      </div>
    </div>
  );
}
export function Ops() {
  const [cost, set] = useState(2000),
    [small, toggle] = useState(false);
  const p = reference(cost, small ? 7000 : 10000);
  return (
    <>
      <Back />
      <div className="eyebrow">Swiggy operations · Illustrative model scenario</div>
      <h1>Can this route qualify?</h1>
      <div className="split equal">
        <div className="stack">
          <section className="panel">
            <div className="eyebrow">Reference basket · Simulated</div>
            <div className="row wraprow choices">
              {[false, true].map((t) => (
                <button
                  key={String(t)}
                  className={'chip ' + (small === t ? 'on' : '')}
                  aria-pressed={small === t}
                  onClick={() => toggle(t)}
                >
                  {t ? '₹70 food' : '₹100 food'}
                </button>
              ))}
            </div>
            {small ? (
              <>
                <h2>₹75 minimum for food</h2>
                <p>Choose another item or edit your basket before checkout.</p>
                <button className="accent" onClick={() => toggle(false)}>
                  Edit basket · Use ₹100 food
                </button>
              </>
            ) : (
              <>
                <Bill bill={p.bill} feeGst={p.feeGst} />
                {!p.eligible && (
                  <p className="notice">
                    Delivery unavailable for this route. Choose another route or edit the basket.
                  </p>
                )}
              </>
            )}
          </section>
          {!small && (
            <section className="panel">
              <h2>Merchant payout</h2>
              <Settlement food={p.bill.food} pack={p.bill.packaging} />
            </section>
          )}
        </div>
        <div className="stack">
          {!small && (
            <section className="panel bill">
              <h2>Delivery cost per order</h2>
              <p>Choose a simulated route</p>
              <div className="row wraprow choices">
                {[2000, p.ceiling, 2500].map((n) => (
                  <button
                    key={n}
                    className={'chip ' + (cost === n ? 'on' : '')}
                    aria-pressed={cost === n}
                    onClick={() => set(n)}
                  >
                    {money(n)}
                  </button>
                ))}
              </div>
              <small>
                22% commission · {money(p.riskAndOther)} other costs &amp; risk · {money(p.netFee)}{' '}
                net fee
              </small>
              <Row label="Net platform revenue" value={p.revenue} />
              <Row label="Delivery cost ceiling" value={p.ceiling} />
              <Row label="Complete delivery cost" value={cost} />
              <div className="tint" aria-live="polite">
                <div className="eyebrow">{p.eligible ? 'Eligible' : 'Ineligible'} · Simulated</div>
                <h2 className="contribution">
                  {p.direct! > 0 ? '+' : ''}
                  {money(p.direct!)}
                </h2>
                <small>Contribution after delivery and variable costs</small>
              </div>
            </section>
          )}
          <section className="panel">
            <h2>Proposed pilot criteria</h2>
            <p>
              12 weeks at NIT Raipur · 100 completed orders per comparable route class before a
              scale decision.
            </p>
            <details>
              <summary>Service and scale checks</summary>
              <p>
                Eligible options in 70% of sampled meal windows, 90% on time, at most 5%
                cancellations or refunds and 30% four-week repeat.
              </p>
              <p>
                Protect rider earnings per active hour and verify merchant contribution. Require
                nonnegative direct contribution by route and 5% incremental margin on food GMV
                before scaling.
              </p>
            </details>
          </section>
          {!offline() && (
            <a className="accent" href="/debug">
              Check menu sources →
            </a>
          )}
        </div>
      </div>
    </>
  );
}
