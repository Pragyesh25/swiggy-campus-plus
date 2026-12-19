import { it, expect } from 'vitest';
import {
  available,
  blocks,
  cards,
  dish,
  freeze,
  progress,
  quote,
  refundUpdate,
  single,
  validateSeedData,
} from './index';
import type { Cart } from '@campus-plus/schemas';
const c: Cart = {
  lines: [single('prb-1')],
  minute: 1200,
  block: blocks[0]!,
  verified: true,
  soldOut: [],
};
it('validates catalogue, sorting, availability and meal index', () => {
  validateSeedData();
  const totals = cards(c).map((x) => x.q.pricing.bill.total);
  expect(totals).toEqual([...totals].sort((a, b) => a - b));
  expect(cards(c).length).toBeGreaterThan(0);
  expect(available(dish('no-1')!, 119)).toBe(true);
  expect(available(dish('no-1')!, 120)).toBe(false);
  expect(available(dish('no-1')!, 1320)).toBe(true);
});
it('rejects invalid carts and blocks stock, time, verification and route changes', () => {
  for (const lines of [
    [],
    [single('fake')],
    [single('vt-1'), single('vt-1')],
    [single('vt-1'), single('night-owl-maggi~6')],
    [{ ...single('vt-1'), qty: 21 }],
  ])
    expect(() => basket({ ...c, lines })).toThrow();
  for (const patch of [
    { verified: false },
    { minute: 360 },
    { soldOut: ['prb-1'] },
    { block: blocks[4]! },
  ])
    expect(quote({ ...c, ...patch }).pricing.eligible).toBe(false);
});
it('freezes quotes, rejects stale totals, restores timeline', () => {
  const q = quote(c),
    id = 'CP-123456789';
  const receipt = freeze(id, c, q.hash, 100, 60, 100);
  expect(() => freeze(id, c, q.hash, 100, 60, 121000)).toThrow();
  expect(() => freeze(id, { ...c, minute: 1201 }, q.hash, 100, 60, 101)).toThrow();
  expect(receipt.quote.hash).toEqual(q.hash);
  expect(progress(100, 10, 60, 11000).state).toBe('delivered');
  expect(progress(100, 10, 60, 1200).state).toBe('preparing');
});

it('keeps refund decisions in sequence and never pays more than the accepted quote', () => {
  const o = freeze('CP-123456789', c, quote(c).hash, 100, 60, 100);
  expect(() => refundUpdate(o, 'requested', 18251)).toThrow();
  const r = refundUpdate(o, 'requested', 5000);
  expect(() => refundUpdate(r, 'settled')).toThrow();
  expect(() => refundUpdate(r, 'approved', 5001)).toThrow();
  const settled = refundUpdate(refundUpdate(r, 'approved'), 'settled');
  expect(() => refundUpdate(settled, 'requested', 13251)).toThrow();
  const rest = refundUpdate(settled, 'requested', 13250);
  const all = refundUpdate(refundUpdate(rest, 'approved'), 'settled');
  expect(all.refundLog).toHaveLength(6);
  expect(() => refundUpdate(all, 'requested', 1)).toThrow();
});

import { basket, confirmBatch } from './quote';
it('freezes two tickets under one payment and refuses altered and ineligible carts', () => {
  const cart = { ...c, lines: [single('vt-1'), single('local-95')] };
  const b = basket(cart);
  const req = { cart, id: 'CP-abcdefgh', issued: 1000, hash: b.hash, speed: 60 };
  const orders = confirmBatch(req, 1100);
  expect(orders).toHaveLength(2);
  expect(orders.reduce((s, o) => s + o.quote.paid, 0)).toBe(25575);
  expect(() => confirmBatch({ ...req, cart: { ...cart, minute: 1201 } }, 1100)).toThrow();
  const cheap = { ...c, lines: [single('local-75'), single('no-1')] };
  expect(() => confirmBatch({ ...req, cart: cheap, hash: basket(cheap).hash }, 1100)).toThrow();
});
