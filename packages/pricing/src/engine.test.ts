import { it, expect } from 'vitest';
import { computePricing as price, type Kitchen, type PricingInput } from './index';
const k: Kitchen = {
  id: 'one',
  food: 10000,
  pack: 500,
  serviceable: true,
  stock: true,
  cost: 2000,
};
const run = (patch: Partial<Kitchen> = {}, cart: Partial<PricingInput> = {}) =>
  price({ kitchens: [{ ...k, ...patch }], verified: true, entitlement: 'checked', ...cart });
it.each([
  [7499, 1000],
  [7500, 1000],
  [9500, 1000],
  [10000, 1000],
  [10001, 1000],
  [10005, 1001],
  [12000, 1200],
  [14999, 1500],
  [15000, 1500],
  [30000, 1500],
])('inclusive platform fee %i', (food, fee) => {
  const q = run({ food });
  expect(q.bill.fee).toBe(fee);
  expect(q.feeGst + q.netFee).toBe(fee);
  expect(q.reason === 'minimum').toBe(food < 7500);
  if (fee === 1000) expect(q.feeGst).toBe(153);
  if (fee === 1500) expect(q.feeGst).toBe(229);
});
it('accounts for every paisa across the range', () => {
  for (let food = 7500; food <= 30000; food++) {
    const q = run({ food });
    if (
      q.bill.total !== q.tax + q.revenue + q.settlement ||
      q.bill.fee !== Math.max(1000, Math.min(1500, Math.floor((food + 5) / 10))) ||
      q.eligible !== q.ceiling >= 2000
    )
      throw Error('Reconciliation failed ' + food);
  }
});
it('blocks unknowns and incompatible entitlements', () => {
  for (const p of [{ cost: null }, { stock: null }, { stock: false }, { serviceable: false }])
    expect(run(p).eligible).toBe(false);
  for (const p of [
    { verified: false },
    { entitlement: 'unknown' as const },
    { credit: { amount: 100, verified: true, compatible: false } },
    { credit: { amount: 0, verified: false, compatible: true } },
  ])
    expect(run({}, p).eligible).toBe(false);
  for (const food of [-1, 0.3, Infinity, NaN]) expect(() => run({ food })).toThrow();
});
it('accounts for different funding and eligibility', () => {
  const b = { amount: 300, verified: true, compatible: true };
  expect(run({}, { credit: b })).toMatchObject({
    direct: -3,
    eligible: false,
    bill: { total: 11700, delivery: null },
  });
  expect(run({ markdown: { ...b, amount: 500 } })).toMatchObject({
    ceiling: 2187,
    bill: { food: 9500, total: 11475 },
  });
  expect(run({ food: 7500, markdown: b }).reason).toBe('minimum');
  expect(run({ markdown: { ...b, compatible: false } }).eligible).toBe(false);
  expect(run({ markdown: b }, { credit: b, otherCharges: 200 })).toMatchObject({
    bill: { food: 9700, total: 11585 },
    direct: -69,
  });
  expect(run({ commissionBps: 1800 }).ceiling).toBe(1897);
  expect(run({ commissionBps: 1500 }).ceiling).toBe(1597);
});
it('requires all legs or a verified complete cost', () => {
  const kitchens = [
    { ...k, food: 7500 },
    { ...k, id: 'two', food: 8000 },
  ];
  expect(run({}, { kitchens })).toMatchObject({
    revenue: 4681,
    direct: -819,
    eligible: false,
    bill: { total: 18775, foodGst: 775, fee: 1500, packaging: 1000 },
  });
  expect(run({}, { kitchens, verifiedSharedRoute: { cost: 2800, verified: true } })).toMatchObject({
    direct: 381,
    eligible: true,
  });
  const r = run({}, { kitchens: kitchens.map((i) => ({ ...i, food: i.food + 10 })) });
  expect(r.invoices.map((i) => i.foodGst)).toEqual([376, 401]);
  expect(r.bill.foodGst).toBe(777);
});
