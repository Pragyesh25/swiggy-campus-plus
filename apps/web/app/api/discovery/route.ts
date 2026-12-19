import { NextRequest } from 'next/server';
import { catalogResolver } from '@campus-plus/mcp';
import { apiSuccess, checkRateLimit, problemResponse } from '@/lib/api-utils';
export async function GET(req: NextRequest) {
  const limited = checkRateLimit(req);
  if (limited) return limited;
  const query = req.nextUrl.searchParams.get('q') || '';
  if (query.length > 60 || /[@:]|\d{7}/.test(query))
    return problemResponse(400, 'Use a dish or restaurant name only');
  const r = await catalogResolver.discoverRestaurants({
    campusId: 'nitr',
    query: req.nextUrl.searchParams.get('q') || '',
    modeOverride: process.env.DEMO_MODE || 'sim',
  });
  return apiSuccess(r.data, r.provenance);
}
