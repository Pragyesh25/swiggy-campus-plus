import { useState } from 'react';
import {
  Search,
  Clock3,
  Heart,
  Moon,
  GraduationCap,
  ArrowRight,
  ChevronRight,
  ChevronDown,
  ArrowUpDown,
  Plus,
  Minus,
  Info,
  Utensils,
  MapPin,
  X,
  SlidersHorizontal,
} from 'lucide-react';
import {
  SEED_MENU_ITEMS as menu,
  isFullMeal,
  isAddon,
  dish,
  available,
  route,
  hours,
  shop,
  cards,
  single,
  quote,
} from '@campus-plus/sim';
import { formatINR as money } from '@campus-plus/pricing';
import type { Line } from '@campus-plus/schemas';
import { useApp, change, cart, current, adjust, go, time, rupees } from '../lib/store';
import { Back, Modal } from './Shell';
export function Photo({ id }: { id: string }) {
  const tile =
    (
      {
        'combo-dal': 0,
        'combo-snack': 6,
        'combo-chole': 3,
        'local-75': 0,
        'local-95': 3,

        'rr-2': 0,
        'rr-3': 1,
        'dp-1': 2,
        'dp-2': 2,
        'cr-1': 3,
        'cr-2': 3,
        'cr-3': 3,
        'vt-1': 4,
        'vt-2': 4,
        'vt-3': 4,
        'vt-4': 4,
        'prb-1': 5,
        'prb-2': 5,
        'prb-3': 5,
        'no-1': 6,
        roll: 7,
        'kr-1': 7,
        'kr-2': 7,
        'nb-1': 8,
        'nb-2': 8,
      } as Record<string, number>
    )[id] ?? 4;
  return (
    <span
      aria-hidden="true"
      className={'food pic-' + (id === 'combo-dal' ? 'local-75' : id)}
      style={{
        backgroundPosition: (tile % 3) * 49 + 1 + '% ' + (Math.floor(tile / 3) * 49 + 1) + '%',
      }}
    />
  );
}
export function Veg({ veg }: { veg: boolean }) {
  return (
    <i
      aria-label={veg ? 'Vegetarian' : 'Non-vegetarian'}
      role="img"
      className={'veg ' + (veg ? '' : 'non')}
    />
  );
}
export function Counter({ l }: { l: Line }) {
  return (
    <div className="counter">
      <button aria-label="Decrease quantity" onClick={() => adjust(l, -1)}>
        <Minus />
      </button>
      {l.qty}
      <button aria-label="Increase quantity" disabled={l.qty >= 20} onClick={() => adjust(l, 1)}>
        <Plus />
      </button>
    </div>
  );
}
export function Home({ open }: { open: (s: string) => void }) {
  const a = useApp(),
    [custom, setCustom] = useState(false),
    [amt, setAmt] = useState('');
  const active = a.allDishes || a.query || a.late || a.veg || a.fullMeal || a.onlySaved || a.budget;
  const results = cards(cart(a)).filter(
    ({ item, p, q }) =>
      q.trip.local &&
      (!a.veg || item.veg) &&
      (!a.fullMeal || isFullMeal(item.id)) &&
      (!a.late || (p.extendedHours && item.availableAfterHours)) &&
      (!a.onlySaved || a.fav.includes(item.id)) &&
      [item.name, p.name, p.cuisine].join(' ').toLowerCase().includes(a.query.trim().toLowerCase()),
  );
  const filtered = results.filter(
    (r) => !a.budget || r.q.pricing.bill.total <= Math.round(a.budget * 100),
  );
  if (a.sort === 'eta') filtered.sort((x, y) => x.q.trip.eta - y.q.trip.eta);
  if (a.sort === 'route') filtered.sort((x, y) => x.q.trip.km - y.q.trip.km);
  const matches = filtered;
  const clear = () =>
    change({
      allDishes: false,
      budget: 0,
      query: '',
      late: false,
      veg: false,
      fullMeal: false,
      onlySaved: false,
      sort: 'price',
    });
  return (
    <>
      <section className="hero">
        <div className="heroCopy">
          <span className="eyebrow">
            <span className="dot" /> Campus Discover
          </span>
          <h1>
            Find a meal
            <br />
            <em>near campus</em>
          </h1>
          <p>Prices include fees, tax, packing and ₹0 delivery.</p>
          <div className="row hero-actions">
            <button
              className="primary"
              onClick={() => {
                clear();
                change({ budget: 150, fullMeal: true });
                document.getElementById('browse')?.scrollIntoView({ behavior: 'smooth' });
              }}
            >
              Explore meals up to ₹150
              <ArrowRight />
            </button>
            <button className="why" onClick={() => open('compare')}>
              How pricing works <ChevronRight />
            </button>
          </div>
        </div>
      </section>
      <section id="browse">
        <div className="between intro">
          <div>
            <h2>Campus Local</h2>
            <button className="muted inline" onClick={() => open('demo')}>
              <Clock3 /> {time(a.minute)} · Within 1.5 km <ChevronDown />
            </button>
          </div>
          <label className="search">
            <Search />
            <input
              aria-label="Search food or kitchens"
              placeholder="Search dishes or kitchens"
              value={a.query}
              onChange={(e) => change({ query: e.target.value })}
            />
            {a.query && (
              <button aria-label="Clear search" onClick={() => change({ query: '' })}>
                <X />
              </button>
            )}
          </label>
        </div>
        <div className="filters">
          <button
            className={
              'chip ' +
              (!active ||
              (a.allDishes &&
                !a.veg &&
                !a.fullMeal &&
                !a.late &&
                !a.query &&
                !a.budget &&
                !a.onlySaved)
                ? 'on'
                : '')
            }
            onClick={() => {
              clear();
              change({ allDishes: true });
            }}
          >
            All
          </button>
          {[100, 150, 200].map((b) => (
            <button
              key={b}
              className={'chip ' + (a.budget === b ? 'on' : '')}
              onClick={() => change({ budget: a.budget === b ? 0 : b })}
            >
              Up to ₹{b}
            </button>
          ))}
          <button
            className={'chip ' + (a.budget && ![100, 150, 200].includes(a.budget) ? 'on' : '')}
            onClick={() => {
              setAmt(String(a.budget || ''));
              setCustom(true);
            }}
          >
            <SlidersHorizontal />
            {a.budget && ![100, 150, 200].includes(a.budget) ? rupees(a.budget) : 'Budget'}
          </button>
          <button
            className={'chip ' + (a.fullMeal ? 'on' : '')}
            aria-pressed={a.fullMeal}
            onClick={() => change({ fullMeal: !a.fullMeal })}
          >
            <Utensils /> Full meals
          </button>
          <button className={'chip ' + (a.veg ? 'on' : '')} onClick={() => change({ veg: !a.veg })}>
            <Veg veg />
            Veg only
          </button>
          <button
            className={'chip ' + (a.late ? 'on' : '')}
            onClick={() => change({ late: !a.late })}
          >
            <Moon />
            AfterHours
          </button>
          <button
            aria-label="Saved meals"
            className={'chip ' + (a.onlySaved ? 'on' : '')}
            onClick={() => change({ onlySaved: !a.onlySaved })}
          >
            <Heart />
          </button>
          <label className="sort">
            <ArrowUpDown />
            <select
              aria-label="Sort meals"
              value={a.sort}
              onChange={(e) => change({ sort: e.target.value })}
            >
              <option value="price">Lowest total</option>
              <option value="eta">Fastest first</option>
              <option value="route">Nearest first</option>
            </select>
          </label>
        </div>
        <div className="between summary">
          <button onClick={() => open('about')}>
            {matches.length} {active ? 'matches' : 'local picks'} <Info />
          </button>
          <button className="accent" onClick={() => go('/access')}>
            <GraduationCap /> {'Student Rewards'}
            <ChevronRight />
          </button>
        </div>
        {a.late && (
          <p className="notice">
            Showing open dishes also offered during extended hours. Use the clock to preview
            late-night service.
          </p>
        )}
        {matches.length === 0 ? (
          <div className="panel empty">
            <Utensils />
            <h2>No matches right now</h2>
            <p>
              {results.length
                ? results[0]!.item.name +
                  ' is the closest option at ' +
                  money(results[0]!.q.pricing.bill.total) +
                  '.'
                : a.onlySaved
                  ? 'Tap a heart to save a meal.'
                  : 'Try another dish or change the demo time or delivery point.'}
            </p>
            {a.budget > 0 && results[0] && (
              <button
                className="back"
                onClick={() => change({ budget: results[0]!.q.pricing.bill.total / 100 })}
              >
                Show nearest match · {money(results[0]!.q.pricing.bill.total)}
              </button>
            )}
            <button className="primary" onClick={clear}>
              Clear filters
            </button>{' '}
            <button className="back" onClick={() => open('demo')}>
              Change time
            </button>
          </div>
        ) : (
          <div className="grid">
            {matches.map(({ item, p, q }) => {
              const liked = a.fav.includes(item.id),
                show = () => go('/menu/' + p.id + '?item=' + item.id);
              return (
                <article className="meal" key={item.id}>
                  <div className="picture">
                    <button className="photoBtn" aria-label={'View ' + item.name} onClick={show}>
                      <Photo id={item.id} />
                    </button>
                    <span className="eta">
                      <Clock3 />
                      {q.trip.eta} min
                    </span>
                  </div>
                  <button
                    className={'like ' + (liked ? 'liked' : '')}
                    aria-label={'Save ' + item.name}
                    aria-pressed={liked}
                    onClick={() =>
                      change({
                        fav: liked ? a.fav.filter((x) => x !== item.id) : [...a.fav, item.id],
                      })
                    }
                  >
                    <Heart fill={liked ? 'currentColor' : 'none'} />
                  </button>
                  <div className="mealbody">
                    <button className="dishname" onClick={show}>
                      <Veg veg={item.veg} />
                      {item.name}
                    </button>
                    <div className="sub">
                      {p.name} · {q.trip.km.toFixed(1)} km
                      <small>
                        {item.category === 'Combos' ? 'Combo · ' : ''}
                        {rupees(item.pricePaise / 100)} food
                        {hours(p, a.minute).extended ? ' · AfterHours' : ''}
                      </small>
                    </div>
                    <div className="between">
                      <div>
                        <strong className="price">{money(q.pricing.bill.total)}</strong>
                        <small>Total for one</small>
                      </div>
                      <button className="add" onClick={show}>
                        View <ChevronRight />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
      {custom && (
        <Modal title="Set your maximum total" close={() => setCustom(false)}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              change({ budget: Number(amt) });
              setCustom(false);
            }}
          >
            <label>
              Budget in rupees
              <input
                type="number"
                autoFocus
                min="1"
                step=".01"
                max="10000"
                placeholder="180"
                required
                value={amt}
                onChange={(e) => setAmt(e.target.value)}
              />
            </label>
            <p>Includes food, packaging, taxes, delivery and applicable benefits for one item.</p>
            <button className="primary full">Show meals</button>
          </form>
        </Modal>
      )}
    </>
  );
}
export function Menu({ id, selected }: { id: string; selected: string }) {
  const a = useApp(),
    p = shop(id),
    q = current(a);
  if (!p?.isCampusPlus)
    return (
      <>
        <Back />
        <h2>Kitchen unavailable</h2>
      </>
    );
  const trip = route(p, a.block),
    h = hours(p, a.minute);
  const hasSides =
    p.isCampusPlus &&
    h.open &&
    trip.serviceable &&
    a.lines.some((l) => dish(l.id)?.restaurantId === id && !isAddon(l.id));
  const list = menu
    .filter((m) => m.restaurantId === id && !isAddon(m.id))
    .sort(
      (x, y) =>
        Number(available(y, a.minute)) - Number(available(x, a.minute)) ||
        Number(y.id === selected) - Number(x.id === selected),
    );
  return (
    <section className="narrow wide">
      <Back />
      <div className="panel">
        <div className="eyebrow">Sample menu · {time(a.minute)}</div>
        <h1>{p.name}</h1>
        <p>{p.cuisine}</p>
        <div className="row wraprow">
          <span className="tag">
            <MapPin />
            {trip.km} km
          </span>
          <span className="tag">
            <Clock3 />
            {trip.eta} min
          </span>
          <span className="tag">
            {!trip.serviceable
              ? 'Outside delivery zone'
              : h.extended
                ? 'AfterHours'
                : h.open
                  ? 'Open'
                  : 'Closed'}{' '}
            · {p.hours}
          </span>
        </div>
        {p.extendedHours && (
          <p>
            AfterHours options from {p.extendedHours.open} to {p.extendedHours.close}
          </p>
        )}
      </div>
      <div className="between">
        <h2 className="sectionTitle">Menu</h2>
        {hasSides && (
          <button
            className="accent"
            onClick={() => document.getElementById('extras')?.scrollIntoView({ block: 'start' })}
          >
            Choose sides <ChevronDown />
          </button>
        )}
      </div>
      <div className="panel menu">
        {list.map((m) => {
          const line = single(m.id);
          const existing = a.lines.find((l) => l.id === m.id);
          const amount =
            trip.serviceable && available(m, a.minute) && !a.soldOut.includes(m.id)
              ? quote(cart(a, [line])).pricing
              : null;
          const ready = amount?.eligible;
          const preview =
            ready && a.lines.length && !existing
              ? current({ ...a, lines: [...a.lines, line] })
              : null;
          return (
            <div key={m.id} className="menuItem">
              <div>
                <h3>
                  <Veg veg={m.veg} /> {m.name}
                </h3>
                <p>
                  {m.description}
                  {m.category === 'Combos' ? ' · Combo price' : ''}
                </p>
                <b>{rupees(m.pricePaise / 100)}</b> · {rupees(m.packagingPaise / 100)} packaging
                {ready && (
                  <>
                    <small>
                      <b>{money(amount.bill.total)} total for one</b>
                      {' · ₹0 delivery'}
                      {preview && (
                        <small className="cartPreview">
                          {preview.pricing.eligible
                            ? 'Cart with this item · ' + money(preview.total)
                            : 'This combination needs a cart change'}
                        </small>
                      )}
                    </small>
                  </>
                )}
              </div>
              <div className="thumb">
                <Photo id={m.id} />
                {!ready ? (
                  <span className="tag">
                    {!h.open
                      ? 'Opens ' + p.hours.split('–')[0]
                      : !trip.serviceable
                        ? 'Unavailable'
                        : a.soldOut.includes(m.id)
                          ? 'Sold out'
                          : amount
                            ? 'Try another location'
                            : m.nextOpenTime || 'Unavailable'}
                  </span>
                ) : existing ? (
                  <Counter l={existing} />
                ) : (
                  <button
                    className="add"
                    disabled={a.lines.length >= 50}
                    aria-label={'Add ' + m.name}
                    onClick={() => adjust(line, 1)}
                  >
                    Add <Plus />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
      {hasSides && (
        <section id="extras" className="panel extras">
          <h2>On the side</h2>
          <p>Optional extras from {p.name}. Prices before GST.</p>
          {menu
            .filter(
              (m) =>
                m.restaurantId === id &&
                isAddon(m.id) &&
                available(m, a.minute) &&
                !a.soldOut.includes(m.id),
            )
            .map((m) => {
              const l = a.lines.find((x) => x.id === m.id);
              const next = !l && q ? current({ ...a, lines: [...a.lines, single(m.id)] }) : null;
              return (
                <div className="between line" key={m.id}>
                  <span>
                    <Veg veg={m.veg} /> {m.name} · {rupees(m.pricePaise / 100)}
                    {m.packagingPaise > 0 && <small>+ {money(m.packagingPaise)} packing</small>}
                    {next?.pricing.eligible && (
                      <small>Cart with this side · {money(next.total)}</small>
                    )}
                  </span>
                  {l ? (
                    <Counter l={l} />
                  ) : (
                    <button
                      className="add"
                      disabled={a.lines.length >= 50}
                      aria-label={'Add ' + m.name}
                      onClick={() => adjust(single(m.id), 1)}
                    >
                      Add <Plus />
                    </button>
                  )}
                </div>
              );
            })}
        </section>
      )}
      {a.lines.length > 0 && (
        <button aria-live="polite" className="primary full sticky" onClick={() => go('/checkout')}>
          {q?.pricing.eligible
            ? money(q.total) +
              ' · ' +
              q.tickets.length +
              ' kitchen' +
              (q.tickets.length > 1 ? 's' : '')
            : 'Review cart'}
          <span>
            View cart <ArrowRight />
          </span>
        </button>
      )}
    </section>
  );
}
