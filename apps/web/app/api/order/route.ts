import { handler } from '@/lib/handlers';
import { freeze, quote, type Snapshot } from '@campus-plus/sim';
import type { Cart } from '@campus-plus/schemas';
const receipts = new Map<string, Snapshot>();
export const POST = handler(
  (r: { id: string; cart: Cart; hash: string; issued: number; speed: number }) => {
    const saved = receipts.get(r.id);
    if (saved) {
      if (saved.quote.hash !== r.hash || quote(r.cart).hash !== r.hash || saved.speed !== r.speed)
        throw Error('Order conflict');
      return saved;
    }
    const o = freeze(r.id, r.cart, r.hash, r.issued, r.speed);
    if (receipts.size >= 250) receipts.delete(receipts.keys().next().value!);
    receipts.set(r.id, o);
    return o;
  },
);
