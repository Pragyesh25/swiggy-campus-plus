import { expect, it } from 'vitest';
import {
  rate,
  openCase,
  respond,
  settleDue,
  cancelTicket,
  remaining,
  single,
  blocks,
  basket,
  confirmBatch,
} from './index';
const cart = {
  block: blocks[0]!,
  minute: 1200,
  soldOut: [],
  verified: true,
  lines: [single('vt-1'), single('local-95')],
};
const [order, other] = confirmBatch(
  { cart, id: 'CP-123456789', speed: 60, hash: basket(cart).hash, issued: 1000 },
  1000,
);
const o = order!,
  now = 50000;
it('prevents reviews on active and cancelled orders, and rejects invalid stars', () => {
  expect(() => rate(o, 4, 5, '', 1001)).toThrow();
  const cancelled = cancelTicket(o, 1100);
  expect(() => rate(cancelled, 4, 5, '', now)).toThrow();
  for (const n of [-1, 0, 1.2, 6, NaN]) expect(() => rate(o, n, 2, '', now)).toThrow();
  expect(() => rate(o, 4, 5, 'x'.repeat(401), now)).toThrow();
  expect(rate(rate(o, 2, 3, 'ok', now), 4, 5, 'Edited', now + 1).rating?.food).toBe(4);
});
it('cancellation returns only its share once and is unavailable after pickup', () => {
  const c = cancelTicket(o, 1100);
  expect(remaining(c)).toBe(0);
  expect(c.refund! + remaining(other!)).toBe(25575);
  expect(() => cancelTicket(c, 1200)).toThrow();
  expect(() => cancelTicket(o, now)).toThrow();
  expect(() => openCase(c, 'Food quality', '', 'Review', 1, now)).toThrow();
});
it('limits cases to one pending request per ticket and validates the affected line', () => {
  expect(() => openCase(o, 'Missing item', 'local-95', 'help', 500, now)).toThrow();
  expect(() => openCase(o, 'Missing item', '', 'help', 500, 1100)).toThrow();
  expect(() => openCase(o, 'Wrong item', '', 'help', remaining(o) + 1, now)).toThrow();
  const t = openCase(o, 'Missing item', 'vt-1', 'Missing roti', 1000, now);
  expect(() => openCase(t, 'Missing item', '', 'Missing roti', 1000, now)).toThrow();
  expect(() => respond(t, t.cases![0]!.id, 'Student', 'x', 'approved', now)).toThrow();
  expect(() => respond(t, 'bad', 'Care', 'x', 'approved', now)).toThrow();
});
it('settles partial and remaining balances after the simulated delay, once each', () => {
  const t = openCase(o, 'Missing item', 'vt-1', 'Missing roti', 1000, now);
  const a = respond(t, t.cases![0]!.id, 'Care', 'Checked', 'approved', now);
  expect(settleDue(a, now + 3999)).toBe(a);
  const r = settleDue(a, now + 4000);
  expect(settleDue(r, now + 9000)).toBe(r);
  expect(remaining(r)).toBe(o.quote.paid - 1000);
  const b = openCase(r, 'Food quality', '', 'Another issue', remaining(r), now + 5000);
  const c = respond(b, b.cases![0]!.id, 'Care', 'Checked', 'approved', now + 5000);
  expect(remaining(settleDue(c, now + 10000))).toBe(0);
  expect(remaining(other!)).toBe(other!.quote.paid);
});
it('declines without money movement and accepts nonfinancial support messages', () => {
  const t = openCase(o, 'Wrong item', '', 'Mismatch', 1000, now);
  const r = respond(t, t.cases![0]!.id, 'Care', 'More information needed', 'declined', now);
  expect(remaining(r)).toBe(o.quote.paid);
  const c = openCase(r, 'Delivery help', '', 'Help', 0, now);
  const id = c.cases![0]!.id;
  const reply = respond(c, id, 'Care', 'Please check your ticket', 'reply', now);
  const answer = respond(reply, id, 'Student', 'Thanks', 'reply', now);
  expect(respond(answer, id, 'Care', 'All done', 'resolved', now).cases![0]!.messages).toHaveLength(
    4,
  );
  expect(() => respond(answer, id, 'Care', 'x', 'approved', now)).toThrow();
});
