import { it, expect } from 'vitest';
import { reference, stress, merchant } from './index';
it('reconciles kitchen and platform revenue', () => {
  expect(reference(2000)).toMatchObject({
    direct: 297,
    ceiling: 2297,
    revenue: 3047,
    tax: 1049,
    settlement: 7904,
    bill: { total: 12000 },
  });
  expect(merchant({ food: 10000, pack: 500 }).settlement).toBe(7904);
  expect(reference(2000, 7500)).toMatchObject({
    direct: -253,
    settlement: 6053,
    tax: 825,
    ceiling: 1747,
    eligible: false,
  });
  expect(reference(1700, 8000)).toMatchObject({ direct: 157, eligible: true });
  expect(reference(2000, 8000).eligible).toBe(false);
  expect(reference(2297)).toMatchObject({ direct: 0, eligible: true });
  expect(reference(2500)).toMatchObject({ direct: -203, eligible: false });
});
it('counts blocked quotes in stress data only', () => {
  expect(stress(2000)).toMatchObject({
    gmv: 43700000,
    orders: 4000,
    fees: 3896800,
    commission: 9614000,
    revenue: 13510800,
    net: 697600,
    direct: 2510800,
    blocked: 1000,
  });
});
it.each([
  [1628, 21856],
  [1800, 14976],
  [2000, 6976],
  [2200, -1024],
  [2500, -13024],
  [3100, -37024],
  [4000, -73024],
  [5000, -113024],
])('internal sensitivity at %i', (cost, net) => expect(stress(cost).net).toBe(net * 100));
