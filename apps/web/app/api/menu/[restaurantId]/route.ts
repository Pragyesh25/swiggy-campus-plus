import { NextRequest } from 'next/server';
import { catalogResolver } from '@campus-plus/mcp';
import { apiSuccess, checkRateLimit, problemResponse } from '@/lib/api-utils';
export async function GET(
  req: NextRequest,
  context: { params: Promise<{ restaurantId: string }> },
) {
  const limited = checkRateLimit(req);
  if (limited) return limited;
  const r = await catalogResolver.getMenu({
    ...(await context.params),
    modeOverride: process.env.DEMO_MODE || 'sim',
  });
  return r.data ? apiSuccess(r.data, r.provenance) : problemResponse(404, 'Unavailable');
}
