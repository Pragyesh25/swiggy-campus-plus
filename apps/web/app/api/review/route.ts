import { handler } from '@/lib/handlers';
import { basket, confirmBatch, type Review } from '@campus-plus/sim';
export const POST = handler((r: Review & { confirm?: boolean }) =>
  r.confirm ? confirmBatch(r) : basket(r.cart),
);
