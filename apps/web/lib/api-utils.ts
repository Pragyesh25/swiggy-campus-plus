import { NextRequest, NextResponse } from 'next/server';
import type { ProblemDetails, Provenance } from '@campus-plus/schemas';
import type { ZodError } from 'zod';

const rateBucket = new Map<string, { count: number; resetAt: number }>();

export function checkRateLimit(
  req: NextRequest,
  limit = 300,
  windowMs = 60_000,
): NextResponse | null {
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'local';
  const now = Date.now();
  const entry = rateBucket.get(ip);
  if (!entry || now >= entry.resetAt) {
    rateBucket.set(ip, { count: 1, resetAt: now + windowMs });
    return null;
  }
  entry.count += 1;
  if (entry.count > limit) {
    return problemResponse(429, 'Too Many Requests', 'Rate limit exceeded on /api/*');
  }
  return null;
}

export function problemResponse(
  status: number,
  title: string,
  detail?: string,
  errors?: Record<string, string[]>,
): NextResponse {
  const body: ProblemDetails = {
    type: `https://campus-plus.swiggy.dev/problems/${status}`,
    title,
    status,
    detail,
    errors,
  };
  return NextResponse.json(body, {
    status,
    headers: { 'Content-Type': 'application/problem+json' },
  });
}

export function zodProblemResponse(err: ZodError): NextResponse {
  const fieldErrors: Record<string, string[]> = {};
  for (const issue of err.issues) {
    const key = issue.path.join('.') || 'body';
    fieldErrors[key] = [...(fieldErrors[key] ?? []), issue.message];
  }
  return problemResponse(400, 'Invalid request payload', 'Schema validation failed', fieldErrors);
}

export function apiSuccess<T>(data: T, provenance: Provenance, status = 200): NextResponse {
  return NextResponse.json({ data, provenance }, { status });
}

export function simProvenance(): Provenance {
  return {
    source: 'simulated',
    fetchedAt: new Date().toISOString(),
  };
}

export function extractModeOverride(req: NextRequest): string | null {
  return req.headers.get('x-demo-mode') ?? req.nextUrl.searchParams.get('mode');
}
