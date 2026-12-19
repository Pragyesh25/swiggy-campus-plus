import { NextRequest } from 'next/server';
import { apiSuccess, checkRateLimit, problemResponse, simProvenance } from './api-utils';
export function handler<T>(fn: (data: T) => unknown) {
  return async (req: NextRequest) => {
    const limited = checkRateLimit(req);
    if (limited) return limited;
    try {
      return apiSuccess(fn(await req.json()), simProvenance());
    } catch {
      return problemResponse(
        400,
        'Invalid or expired demo request',
        'Refresh the quote and check items and settings.',
      );
    }
  };
}
