import { assertNonNegativeInt as uint, roundBps } from './money';
export const policy = {
  version: 'CP-2026-12-19',
  minimum: 7500,
  other: 600,
  risk: 150,
  commissionBps: 2200,
} as const;
export type Benefit = { amount: number; verified: boolean; compatible: boolean };
export type Kitchen = {
  id: string;
  food: number;
  pack: number;
  cost: number | null;
  stock: boolean | null;
  serviceable: boolean;
  commissionBps?: number;
  markdown?: Benefit;
};
export type PricingInput = {
  kitchens: Kitchen[];
  verified: boolean;
  entitlement: 'checked' | 'unknown';
  credit?: Benefit;
  otherCharges?: number;
  verifiedSharedRoute?: { cost: number; verified: true };
};
export function grossFee(food: number) {
  return Math.max(1000, Math.min(1500, roundBps(food, 1000)));
}
function amount(v: number) {
  if (uint(v, 'amount') > 100000000) throw Error('Amount out of range');
  return v;
}
function valid(b?: Benefit) {
  return b === undefined || (b?.verified === true && b?.compatible === true);
}
export function invoice(k: Kitchen) {
  const markdown = amount(k.markdown === undefined ? 0 : k.markdown.amount);
  const food = amount(amount(k.food) - markdown),
    packaging = amount(k.pack),
    foodGst = roundBps(food, 500);
  const rate =
    k.commissionBps === undefined ? policy.commissionBps : uint(k.commissionBps, 'commission');
  if (rate > 10000) throw Error('Invalid commission');
  const commission = roundBps(food, rate),
    commissionGst = roundBps(commission, 1800);
  return {
    id: k.id,
    food,
    markdown,
    foodGst,
    packaging,
    commission,
    commissionGst,
    settlement: food + packaging - commission - commissionGst,
  };
}
export function computePricing(x: PricingInput) {
  const ks = x.kitchens;
  if (
    !ks.length ||
    ks.length > 50 ||
    ks.some((k) => !k.id) ||
    new Set(ks.map((k) => k.id)).size !== ks.length
  )
    throw Error('Expected one invoice per kitchen');
  const invoices = ks.map(invoice);
  const sum = (field: Exclude<keyof ReturnType<typeof invoice>, 'id'>) =>
    invoices.reduce((n, i) => n + i[field], 0);
  const food = sum('food'),
    foodGst = sum('foodGst'),
    packaging = sum('packaging'),
    commission = sum('commission');
  const fee = grossFee(food),
    netFee = Math.round((fee * 100) / 118),
    feeGst = fee - netFee;
  const credit = amount(x.credit === undefined ? 0 : x.credit.amount),
    other = amount(x.otherCharges === undefined ? 0 : x.otherCharges);
  const total = food + foodGst + packaging + fee + other - credit;
  if (total < 0) throw Error('Credit exceeds bill');
  const revenue = commission + netFee,
    riskAndOther = ks.length * (policy.other + policy.risk),
    ceiling = revenue - riskAndOther - credit;
  const cost =
    x.verifiedSharedRoute?.verified === true && ks.length > 1
      ? amount(x.verifiedSharedRoute.cost)
      : ks.some((k) => k.cost == null)
        ? null
        : ks.reduce((n, k) => n + amount(k.cost!), 0);
  const direct = cost === null ? null : ceiling - cost;
  const reason =
    x.verified !== true
      ? 'student'
      : food < policy.minimum
        ? 'minimum'
        : x.entitlement !== 'checked' || !valid(x.credit) || ks.some((k) => !valid(k.markdown))
          ? 'benefit'
          : ks.some((k) => k.stock !== true)
            ? 'stock'
            : ks.some((k) => k.serviceable !== true) || direct === null || direct < 0
              ? 'route'
              : null;
  const eligible = reason === null;
  return {
    version: policy.version,
    invoices,
    eligible,
    reason,
    netFee,
    feeGst,
    revenue,
    commission,
    settlement: sum('settlement'),
    tax: foodGst + feeGst + sum('commissionGst'),
    riskAndOther,
    cost,
    ceiling,
    direct,
    bill: { food, foodGst, packaging, fee, credit, other, delivery: eligible ? 0 : null, total },
  };
}
export type Pricing = ReturnType<typeof computePricing>;
export function checksum(data: unknown) {
  const s = JSON.stringify(data);
  let hash = 2166136261;
  for (let i = 0; i < s.length; i++) hash = Math.imul(hash ^ s.charCodeAt(i), 16777619);
  return (hash >>> 0).toString(16).padStart(8, '0');
}
