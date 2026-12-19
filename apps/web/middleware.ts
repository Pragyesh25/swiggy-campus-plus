import { NextResponse } from 'next/server';

export function middleware() {
  const res = NextResponse.next();
  res.headers.set('Cache-Control', 'private, no-store');
  return res;
}
