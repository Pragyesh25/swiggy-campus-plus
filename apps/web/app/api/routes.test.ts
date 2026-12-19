import { NextRequest } from 'next/server';
import { expect, it } from 'vitest';

import { single, blocks } from '@campus-plus/sim';
import { POST as cart } from './cart/route';
import { POST as confirm } from './order/route';
import { POST as ops } from './dashboard/ops/route';
import { middleware } from '../../middleware';
function req(obj: unknown) {
  return new NextRequest('http://localhost/api/cart', {
    method: 'POST',
    body: JSON.stringify(obj),
  });
}
const c = {
  block: blocks[0],
  minute: 1200,
  lines: [single('vt-1')],
  soldOut: [],

  verified: true,
};
it('checks quote parity, rejects a changed destination and deduplicates confirmation', async () => {
  const r = await (await cart(req(c))).json();
  expect(r.data.pricing.bill.total).toBe(14800);
  const payload = { cart: c, hash: r.data.hash, speed: 60, issued: Date.now(), id: 'CP-12345678' };
  expect((await confirm(req({ ...payload, cart: { ...c, block: blocks[1] } }))).status).toBe(400);
  const one = await (await confirm(req(payload))).json();
  const two = await (await confirm(req(payload))).json();
  expect(one.data.quote.paid).toBe(14800);
  expect(one.data).toEqual(two.data);
  expect((await confirm(req({ ...payload, hash: 'x' }))).status).toBe(400);
});

import { POST as review } from './review/route';
it('restricts route overrides and rechecks availability', async () => {
  expect((await cart(req({ ...c, lines: [] }))).status).toBe(400);
  expect((await ops(req({ cost: 1 }))).status).toBe(400);
  expect((await review(req({ cart: { ...c, cost: 0 } }))).status).toBe(400);
  const ticket = { ...c, lines: [single('vt-1'), single('local-95')] };
  const r = await (await review(req({ cart: ticket }))).json();
  expect(r.data.pricing.bill.fee).toBe(1500);
  const body = {
    id: 'CP-abcdefgh',
    issued: Date.now(),
    hash: r.data.hash,
    speed: 60,
    confirm: true,
  };
  expect((await review(req({ ...body, cart: ticket }))).status).toBe(200);
  expect((await review(req({ ...body, cart: { ...ticket, soldOut: ['vt-1'] } }))).status).toBe(400);
});
it('opens without a password', () => {
  expect(middleware().headers.get('WWW-Authenticate')).toBeNull();
});
