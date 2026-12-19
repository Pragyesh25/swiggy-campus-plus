import { z } from 'zod';

export const ProvenanceSourceSchema = z.enum(['mcp', 'mcp-recorded', 'simulated']);
export type ProvenanceSource = z.infer<typeof ProvenanceSourceSchema>;

export const ProvenanceSchema = z.object({
  source: ProvenanceSourceSchema,
  fetchedAt: z.string(),
  tool: z.string().optional(),
});
export type Provenance = z.infer<typeof ProvenanceSchema>;

export function createApiEnvelopeSchema<T extends z.ZodTypeAny>(dataSchema: T) {
  return z.object({
    data: dataSchema,
    provenance: ProvenanceSchema,
  });
}

export const ProblemDetailsSchema = z.object({
  type: z.string(),
  title: z.string(),
  status: z.number().int(),
  detail: z.string().optional(),
  instance: z.string().optional(),
  errors: z.record(z.string(), z.array(z.string())).optional(),
});
export type ProblemDetails = z.infer<typeof ProblemDetailsSchema>;

export const CampusSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  shortName: z.string().min(1),
  city: z.string().min(1),
  status: z.enum(['active', 'coming_soon']),
  centroid: z.object({
    lat: z.number(),
    lng: z.number(),
  }),
  radiusKm: z.number().positive(),
  hostelBlocks: z.array(z.string()),
});
export type Campus = z.infer<typeof CampusSchema>;

export const RestaurantTypeSchema = z.enum(['local', 'campus', 'cloud']);
export type RestaurantType = z.infer<typeof RestaurantTypeSchema>;

export const ExtendedHoursSchema = z.object({
  label: z.string(),
  open: z.string(),
  close: z.string(),
});
export type ExtendedHours = z.infer<typeof ExtendedHoursSchema>;

export const RestaurantSchema = z.object({
  id: z.string().min(1),
  campusId: z.string().min(1),
  name: z.string().min(1),
  type: RestaurantTypeSchema,
  cuisine: z.string().min(1),
  distanceKm: z.number().nonnegative(),
  etaMin: z.number().int().positive(),
  rating: z.number().min(1).max(5),
  hours: z.string().min(1),
  extendedHours: ExtendedHoursSchema.optional(),
  commissionBps: z.number().int().nonnegative(),
  heroDish: z.string().min(1),
  heroFoodPaise: z.number().int().positive(),
  heroPackagingPaise: z.number().int().nonnegative(),
  isCampusPlus: z.boolean(),
});
export type Restaurant = z.infer<typeof RestaurantSchema>;

export const MenuItemSchema = z.object({
  id: z.string().min(1),
  restaurantId: z.string().min(1),
  name: z.string().min(1),
  description: z.string(),
  pricePaise: z.number().int().positive(),
  veg: z.boolean(),
  packagingPaise: z.number().int().nonnegative(),
  available: z.boolean(),
  availableAfterHours: z.boolean(),
  nextOpenTime: z.string().optional(),
  category: z.string().min(1),
});
export type MenuItem = z.infer<typeof MenuItemSchema>;

export type OrderState =
  'placed' | 'preparing' | 'pickedUp' | 'outForDelivery' | 'delivered' | 'cancelled';
export interface OrderTimelineStep {
  state: OrderState;
  label: string;
  detail: string;
  completed: boolean;
  active: boolean;
  timestamp?: string;
}
export const LineSchema = z
  .object({ id: z.string().min(1), qty: z.number().int().min(1).max(20), extra: z.boolean() })
  .strict();
export const CartSchema = z
  .object({
    lines: z.array(LineSchema).min(1).max(50),
    block: z.string(),
    minute: z.number().int().min(0).max(1439),
    verified: z.boolean(),
    soldOut: z.array(z.string().min(1).max(80)).max(120),
  })
  .strict();
export type Cart = z.infer<typeof CartSchema>;
export type Line = z.infer<typeof LineSchema>;
