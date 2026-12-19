import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { blocks, dish, isAddon, basket, type Snapshot } from '@campus-plus/sim';
import type { Cart, Line } from '@campus-plus/schemas';
export const initial = {
  block: blocks[0]!,
  minute: 1200,
  verified: false,
  soldOut: [] as string[],
  speed: 60,
  lines: [] as Line[],
  orders: [] as Snapshot[],
  fav: [] as string[],

  allDishes: false,
  budget: 0,
  veg: false,
  fullMeal: false,
  late: false,
  onlySaved: false,
  sort: 'price',
  query: '',
};
export type State = typeof initial;
export const useApp = create<State>()(
  persist(() => initial, {
    name: 'campus-dec19-r2',
    skipHydration: true,
    // An embedded preview may have storage disabled. The current session should still work.
    storage: createJSONStorage(() => ({
      getItem(key) {
        try {
          return localStorage.getItem(key);
        } catch {
          return null;
        }
      },
      setItem(key, value) {
        try {
          localStorage.setItem(key, value);
        } catch {
          /* Memory only. */
        }
      },
      removeItem(key) {
        try {
          localStorage.removeItem(key);
        } catch {
          /* Memory only. */
        }
      },
    })),
  }),
);
export function change(v: Partial<State>) {
  useApp.setState(v);
}
export const get = () => useApp.getState();
export function cart(a: State, lines = a.lines): Cart {
  const { block, minute, verified, soldOut } = a;
  return { block, minute, verified, soldOut, lines };
}
export function current(a: State) {
  try {
    return basket(cart(a));
  } catch {
    return null;
  }
}
export function adjust(l: Line, by: number) {
  const a = get();
  const same = (b: Line) => l.id === b.id && l.extra === b.extra;
  const lines = a.lines.slice();
  const i = lines.findIndex(same),
    qty = (lines[i]?.qty ?? 0) + by;
  if ((i < 0 && (qty <= 0 || lines.length >= 50)) || qty > 20) return false;
  if (i < 0 && qty > 0) lines.push({ id: l.id, extra: l.extra, qty });
  else if (qty <= 0) lines.splice(i, 1);
  else lines[i] = { id: l.id, extra: l.extra, qty };
  change({
    lines: lines.filter(
      (x) =>
        !isAddon(x.id) ||
        lines.some((y) => !isAddon(y.id) && dish(y.id)?.restaurantId === dish(x.id)?.restaurantId),
    ),
  });
  return true;
}
export const offline = () =>
  typeof window !== 'undefined' &&
  (window.location.protocol === 'file:' || document.documentElement.hasAttribute('data-offline'));
export function go(url: string) {
  if (offline()) {
    window.location.hash = url;
    window.scrollTo(0, 0);
  } else {
    window.history.pushState(null, '', url);
    window.dispatchEvent(new Event('campus-route'));
    window.scrollTo(0, 0);
  }
}
export function time(m: number) {
  return (
    (Math.floor(m / 60) % 12 || 12) +
    ':' +
    String(m % 60).padStart(2, '0') +
    (m >= 720 ? ' pm' : ' am') +
    ' IST'
  );
}
export const rupees = (n: number) =>
  '₹' +
  n.toLocaleString('en-IN', {
    maximumFractionDigits: 2,
    minimumFractionDigits: Number.isInteger(n) ? 0 : 2,
  });
