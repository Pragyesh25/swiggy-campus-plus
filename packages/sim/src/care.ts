import { type Snapshot, refundUpdate } from './quote';
import { progress } from './order-machine';

export type Rating = { food: number; delivery: number; note: string; when: number };
export type Ticket = {
  id: string;
  reason: string;
  item: string;
  amount: number;
  state: 'open' | 'approved' | 'declined' | 'refunded' | 'resolved';
  messages: { by: 'Student' | 'Care'; text: string; when: number }[];
};
export const reasons = [
  'Missing item',
  'Wrong item',
  'Food quality',
  'Delivery help',
  'Billing or refund',
  'Something else',
];
export function remaining(o: Snapshot) {
  return (
    o.quote.paid -
    (o.refundLog ?? []).reduce((sum, e) => sum + (e.status === 'settled' ? e.amount : 0), 0)
  );
}
function stage(o: Snapshot, now: number) {
  return progress(o.created, o.quote.trip.eta, o.speed, now, o.cancelled).state;
}
function clean(s: string) {
  if (typeof s !== 'string' || s.trim().length > 400) throw Error('Use up to 400 characters.');
  return s.trim();
}
export function rate(
  o: Snapshot,
  food: number,
  delivery: number,
  note: string,
  now = Date.now(),
): Snapshot {
  if (
    stage(o, now) !== 'delivered' ||
    ![food, delivery].every((n) => Number.isInteger(n) && n >= 1 && n <= 5)
  )
    throw Error('Rate food and delivery after your order arrives.');
  return { ...o, rating: { food, delivery, note: clean(note), when: now } };
}
export function cancelTicket(o: Snapshot, now = Date.now()): Snapshot {
  if (!['placed', 'preparing'].includes(stage(o, now)) || o.refundStatus)
    throw Error('This order has already been picked up.');
  const amount = o.quote.paid;
  return {
    ...o,
    cancelled: true,
    refund: amount,
    refundStatus: 'settled',
    refundLog: [{ amount, status: 'settled', when: now }],
  };
}
export function openCase(
  o: Snapshot,
  reason: string,
  item: string,
  message: string,
  amount: number,
  now = Date.now(),
): Snapshot {
  const cases = o.cases ?? [];
  if (cases.some((t) => ['open', 'approved'].includes(t.state)))
    throw Error('Follow up on the existing request.');
  if (!reasons.includes(reason) || !clean(message)) throw Error('Choose an issue and describe it.');
  if (item && !o.quote.lines.some((l) => l.id === item))
    throw Error('Select an item from this order.');
  if (
    !Number.isSafeInteger(amount) ||
    amount < 0 ||
    amount > remaining(o) ||
    (amount > 0 && stage(o, now) !== 'delivered')
  )
    throw Error('Check the requested amount.');
  const next = amount ? refundUpdate(o, 'requested', amount, now) : o;
  const ticket: Ticket = {
    id: o.id.slice(-8).toUpperCase() + '-' + (cases.length + 1),
    reason,
    item,
    amount,
    state: 'open',
    messages: [{ by: 'Student', text: clean(message), when: now }],
  };
  return { ...next, cases: [ticket, ...cases] };
}
export function respond(
  o: Snapshot,
  id: string,
  by: 'Student' | 'Care',
  text: string,
  action: 'reply' | 'approved' | 'declined' | 'resolved',
  now = Date.now(),
): Snapshot {
  const [t, ...older] = o.cases ?? [];
  if (!t || t.id !== id || t.state !== 'open') throw Error('This request is closed.');
  if (!clean(text)) throw Error('Add a message first.');
  if (action !== 'reply' && (by !== 'Care' || (action === 'resolved') !== !t.amount))
    throw Error('Invalid support action.');
  const next =
    action === 'approved' || action === 'declined' ? refundUpdate(o, action, t.amount, now) : o;
  const updated: Ticket = {
    ...t,
    state: action === 'reply' ? 'open' : action,
    messages: [...t.messages, { by, text: clean(text), when: now }],
  };
  return { ...next, cases: [updated, ...older] };
}
// A short simulated settlement delay survives refresh. No payment API is involved.
export function settleDue(o: Snapshot, now = Date.now()): Snapshot {
  const t = o.cases?.[0],
    event = o.refundLog?.at(-1);
  if (!t || t.state !== 'approved' || event?.status !== 'approved' || now < event.when + 4000)
    return o;
  return {
    ...refundUpdate(o, 'settled', t.amount, event.when + 4000),
    cases: [{ ...t, state: 'refunded' }, ...o.cases!.slice(1)],
  };
}
