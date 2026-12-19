'use client';

import { QueryClient } from '@tanstack/react-query';
import type { Provenance } from '@campus-plus/schemas';

export function makeQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 15_000,
        retry: 1,
      },
    },
  });
}

export interface ApiEnvelope<T> {
  data: T;
  provenance: Provenance;
}

export async function apiFetch<T>(
  url: string,
  options?: RequestInit & { dataMode?: string },
): Promise<ApiEnvelope<T>> {
  const headers = new Headers(options?.headers);
  if (options?.dataMode) {
    headers.set('x-demo-mode', options.dataMode);
  }
  const res = await fetch(url, {
    ...options,
    headers,
  });
  const json = await res.json();
  if (!res.ok) {
    throw new Error(json?.detail || json?.title || `Request failed (${res.status})`);
  }
  return json as ApiEnvelope<T>;
}
