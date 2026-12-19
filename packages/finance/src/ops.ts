import { computePricing } from '@campus-plus/pricing';
export function reference(cost: number, food = 10000) {
  return computePricing({
    kitchens: [{ id: 'reference', food, pack: 500, cost, stock: true, serviceable: true }],
    verified: true,
    entitlement: 'checked',
  });
}
// Internal stress calculation. Include failed quotes here only to test portfolio sensitivity.
export function stress(cost: number) {
  const rows = [
    [7500, 1000],
    [9000, 1000],
    [10000, 800],
    [15000, 800],
    [18000, 400],
  ] as const;
  const totals = { gmv: 0, revenue: 0, direct: 0, orders: 0, commission: 0, fees: 0, blocked: 0 };
  for (const [food, count] of rows) {
    const p = reference(cost, food);
    totals.orders += count;
    totals.gmv += count * food;
    totals.revenue += count * p.revenue;
    totals.direct += count * p.direct!;
    totals.commission += count * p.commission;
    totals.fees += count * p.netFee;
    if (!p.eligible) totals.blocked += count;
  }
  const displaced = 2800 * 469,
    fixed = 500000;
  return { ...totals, displaced, fixed, net: totals.direct - displaced - fixed };
}
