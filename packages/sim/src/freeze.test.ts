import { it, expect } from 'vitest';
import {
  SEED_MENU_ITEMS as items,
  isAddon,
  blocks,
  single,
  basket,
  available,
  dish,
  validateSeedData,
  sides,
} from './index';
const ctx = { block: blocks[0]!, verified: true, soldOut: [], minute: 1200 };
const mains = items.filter((i) => !isAddon(i.id) && i.category !== 'Reference');
const paid = [
  9375, 9900, 9900, 10000, 11475, 13450, 14025, 14800, 14800, 16525, 17675, 18250, 18250, 19300,
  19500, 20025, 21600, 16800, 17375, 17950,
];
const caps = [
  1747, 1857, 1857, 1857, 2187, 2602, 2755, 2907, 2907, 3364, 3669, 3821, 3821, 4041, 4041, 4151,
  4481, 3516, 3669, 3821,
];
it('checks catalogue and add-on rules', () => {
  validateSeedData();
  expect(mains).toHaveLength(20);
  expect(sides.map((s) => s[1])).toEqual([15, 15, 20, 25, 25, 25, 35, 40, 40, 50]);
  expect(available(dish('vt-4')!, 599)).toBe(true);
  expect(available(dish('vt-4')!, 600)).toBe(false);
  for (const side of items.filter((i) => isAddon(i.id))) {
    const m = mains.find((m) => m.restaurantId === side.restaurantId)!;
    const minute = side.id === 'vt-4' ? 510 : 1200;
    expect(() => basket({ ...ctx, minute, lines: [single(side.id)] })).toThrow();
    const p = basket({ ...ctx, minute, lines: [single(m.id), single(side.id)] }).pricing;
    expect(p.bill.packaging).toBe(side.packagingPaise + m.packagingPaise);
    expect(p.bill.food).toBe(side.pricePaise + m.pricePaise);
    expect(p.eligible).toBe(true);
  }
});
it.each(mains.map((m, i) => ({ m, i })))('all 20 quantities for $m.name', ({ m, i }) => {
  for (let qty = 1; qty <= 20; qty++) {
    const b = basket({
      ...ctx,
      minute: m.id === 'prb-3' ? 780 : 1200,
      lines: [{ ...single(m.id), qty }],
    });
    const v = qty * m.pricePaise;
    expect(b.total).toBe(
      v + qty * m.packagingPaise + v / 20 + Math.min(1500, Math.max(1000, v / 10)),
    );
    expect(b.pricing.eligible).toBe(true);
    if (qty === 1) {
      expect(b.total).toBe(paid[i]);
      expect(b.pricing.ceiling).toBe(caps[i]);
    }
  }
});
it('reconciles every pair of distinct mains, one fee across pickup groups', () => {
  for (const [i, m] of mains.entries())
    for (const n of mains.slice(i + 1)) {
      const b = basket({ ...ctx, lines: [single(n.id), single(m.id)] });
      expect(b.pricing.bill.fee).toBe(1500);
      expect(b.tickets.reduce((s, t) => s + t.paid, 0)).toBe(b.total);
      expect(b.tickets.reduce((s, t) => s + t.feeShare, 0)).toBe(1500);
      expect(b.tickets.length).toBe(n.restaurantId === m.restaurantId ? 1 : 2);
    }
});
