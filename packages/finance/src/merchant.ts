import { invoice } from '@campus-plus/pricing';
export function merchant({ food, pack }: { food: number; pack: number }) {
  return invoice({ id: 'example', food, pack, cost: null, stock: null, serviceable: false });
}
