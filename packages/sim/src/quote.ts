import {
  CartSchema,
  type Cart,
  type Restaurant,
  type Line,
  type MenuItem,
} from '@campus-plus/schemas';
import { computePricing, checksum } from '@campus-plus/pricing';
import {
  SEED_RESTAURANTS as partners,
  SEED_MENU_ITEMS as menu,
  getHostelBlockAdjustment,
  SEED_CAMPUSES,
  isAddon,
} from './seed';
export const blocks = SEED_CAMPUSES[0]!.hostelBlocks;
export const shop = (id: string) => partners.find((p) => p.id === id);
export const dish = (id: string) => menu.find((d) => d.id === id);
export const single = (id: string): Line => ({ id, qty: 1, extra: false });
export function minutes(t: string) {
  const [time, period] = t.trim().split(' '),
    [h, m] = time!.split(':').map(Number);
  return ((h! % 12) + (period === 'PM' ? 12 : 0)) * 60 + m!;
}
export function windowOpen(now: number, start: number, end: number) {
  return start < end ? now >= start && now < end : now >= start || now < end;
}
export function route(p: Restaurant, block: string) {
  const adj = getHostelBlockAdjustment(block),
    km = Math.round((p.distanceKm + adj.extraDistanceKm) * 10) / 10;
  return {
    km,
    eta: p.etaMin + adj.extraEtaMin,
    local: p.isCampusPlus && km <= 1.5,
    serviceable: blocks.includes(block) && km <= 3,
    extraCost: adj.extraFulfilmentPaise,
  };
}
export function hours(p: Restaurant, minute: number) {
  const [a, b] = p.hours.split('–').map(minutes),
    e = p.extendedHours;
  const extended = !!e && windowOpen(minute, minutes(e.open), minutes(e.close));
  return { open: extended || windowOpen(minute, a!, b!), extended };
}
export function available(d: MenuItem, minute: number) {
  const h = hours(shop(d.restaurantId)!, minute);
  if (!d.available || !h.open) return false;
  if (h.extended) return d.availableAfterHours && d.available;
  if (d.id === 'vt-4') return windowOpen(minute, 450, 600);
  if (d.id === 'cr-3') return windowOpen(minute, 690, 1290);
  if (d.id === 'prb-3') return windowOpen(minute, 720, 960);
  return d.available;
}

// Full simulated route cost per pickup. No pooled-route saving in a student cart.
const routes: Record<string, number> = {
  'veg-thali-campus': 1700,
  'night-owl-maggi': 1700,
  'chole-rice-hub': 2100,
  'rajma-rice-corner': 2000,
  'paneer-rice-bowl': 2200,
  'raipur-late-rolls': 2500,
  'biryani-house-raipur': 2400,
};
export function basket(raw: Cart) {
  const c = CartSchema.parse(raw);
  if (!blocks.includes(c.block)) throw Error('Choose a campus address');
  const groups = new Map<string, Line[]>(),
    seen = new Set<string>();
  for (const line of c.lines) {
    const item = dish(line.id);
    if (!item || line.extra || seen.has(line.id) || !shop(item.restaurantId)?.isCampusPlus)
      throw Error('Invalid item');
    seen.add(line.id);
    const key = item.restaurantId;
    groups.set(key, [...(groups.get(key) ?? []), line]);
  }
  const pickups = Array.from(groups, ([shopId, items]) => {
    const p = shop(shopId)!,
      trip = route(p, c.block);
    if (items.every((l) => isAddon(l.id))) throw Error('Select a main first');
    const lines = items.map((l) => {
      const m = dish(l.id)!;
      return {
        ...l,
        name: m.name,
        food: m.pricePaise * l.qty,
        pack: m.packagingPaise * l.qty,
        inStock: available(m, c.minute) && !c.soldOut.includes(l.id),
      };
    });
    return { shop: p.name, shopId, lines, trip, block: c.block, minute: c.minute };
  });
  const pricing = computePricing({
    verified: c.verified,
    entitlement: 'checked',
    kitchens: pickups.map((t) => ({
      id: t.shopId,
      food: t.lines.reduce((n, l) => n + l.food, 0),
      pack: t.lines.reduce((n, l) => n + l.pack, 0),
      serviceable: t.trip.serviceable && t.trip.local,
      stock: t.lines.every((l) => l.inStock),
      cost: routes[t.shopId] === undefined ? null : routes[t.shopId]! + t.trip.extraCost,
      commissionBps: shop(t.shopId)!.commissionBps,
    })),
  });
  const { total, food, fee } = pricing.bill;
  const hash = checksum([c, pickups, pricing]);
  // Allocate the single fee only for cancellation caps. Never reprice a confirmed checkout.
  let through = 0;
  const tickets = pickups.map((t, i) => {
    const invoice = pricing.invoices[i]!;
    const start = Math.round((fee * through) / food);
    through += invoice.food;
    const feeShare = Math.round((fee * through) / food) - start;
    return {
      ...t,
      hash,
      invoice,
      feeShare,
      paid: invoice.food + invoice.foodGst + invoice.packaging + feeShare,
      checkout: {
        ...pricing.bill,
        count: pickups.length,
        feeGst: pricing.feeGst,
        version: pricing.version,
      },
    };
  });
  return { tickets, pricing, total, hash };
}
export type Batch = ReturnType<typeof basket>;
export type Quote = Batch['tickets'][number];
export function quote(c: Cart) {
  const b = basket(c);
  if (b.tickets.length !== 1) throw Error('Single kitchen required');
  return { ...b.tickets[0]!, pricing: b.pricing };
}
export function cards(c: Cart) {
  return menu
    .flatMap((item) => {
      if (isAddon(item.id) || !available(item, c.minute) || c.soldOut.includes(item.id)) return [];
      const p = shop(item.restaurantId)!;
      if (!p?.isCampusPlus) return [];
      const q = quote({ ...c, lines: [single(item.id)] });
      return q.pricing.eligible ? [{ item, p, q }] : [];
    })
    .sort((a, b) => a.q.paid - b.q.paid);
}
export function isFullMeal(id: string) {
  return !isAddon(id) && !['no-1', 'combo-snack', 'roll', 'momos'].includes(id);
}
export type Snapshot = {
  id: string;
  created: number;
  speed: number;
  quote: Quote;
  cancelled?: boolean;
  cases?: import('./care').Ticket[];
  rating?: import('./care').Rating;
  refund?: number;
  refundStatus?: 'requested' | 'approved' | 'declined' | 'settled';
  refundLog?: { when: number; status: NonNullable<Snapshot['refundStatus']>; amount: number }[];
};
export function refundUpdate(
  o: Snapshot,
  status: NonNullable<Snapshot['refundStatus']>,
  amount = o.refund ?? 0,
  now = Date.now(),
) {
  const settled = (o.refundLog ?? []).reduce(
    (n, event) => n + (event.status === 'settled' ? event.amount : 0),
    0,
  );
  if (
    !Number.isSafeInteger(amount) ||
    amount <= 0 ||
    amount > o.quote.paid - settled ||
    o.cancelled
  )
    throw Error('Invalid refund amount');
  const allowed =
    status === 'requested'
      ? !o.refundStatus || o.refundStatus === 'settled' || o.refundStatus === 'declined'
      : status === 'settled'
        ? o.refundStatus === 'approved'
        : o.refundStatus === 'requested';
  if (!allowed || (status !== 'requested' && amount !== o.refund))
    throw Error('Invalid refund transition');
  return {
    ...o,
    refund: amount,
    refundStatus: status,
    refundLog: [...(o.refundLog ?? []), { when: now, status, amount }],
  };
}

export type Review = { id: string; cart: Cart; hash: string; issued: number; speed: number };
export function confirmBatch(r: Review, now = Date.now()): Snapshot[] {
  const b = basket(r.cart);
  if (
    !b.pricing.eligible ||
    b.hash !== r.hash ||
    !/^CP-[a-zA-Z0-9-]{8,52}$/.test(r.id) ||
    ![1, 10, 30, 60].includes(r.speed) ||
    !Number.isSafeInteger(r.issued) ||
    now - r.issued > 120000 ||
    r.issued > now + 5000
  )
    throw Error('Review quote again');
  return b.tickets.map((quote, i) => ({
    quote,
    id: r.id + '-' + (i + 1),
    created: now,
    speed: r.speed,
  }));
}
export function freeze(
  id: string,
  cart: Cart,
  hash: string,
  issued: number,
  speed: number,
  now = Date.now(),
) {
  const tickets = confirmBatch({ id, cart, hash, issued, speed }, now);
  if (tickets.length !== 1) throw Error('Use consolidated checkout');
  return { ...tickets[0]!, id };
}
