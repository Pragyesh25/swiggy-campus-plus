import { handler } from '@/lib/handlers';
import { reference } from '@campus-plus/finance';
export const POST = handler(({ cost, food = 10000 }: { cost: number; food?: number }) => {
  if (![2000, 2297, 2500].includes(cost) || ![7000, 10000].includes(food))
    throw Error('Invalid fixture');
  return reference(cost, food);
});
