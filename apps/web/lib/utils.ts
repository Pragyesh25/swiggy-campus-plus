import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Hashes demo verification input client-side and immediately discards raw PII.
 */
export async function hashDemoStudentId(rawInput: string): Promise<string> {
  const normalized = rawInput.trim().toLowerCase() || 'aarav@nitr.ac.in';
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const data = new TextEncoder().encode(normalized);
    const digest = await crypto.subtle.digest('SHA-256', data);
    const hex = Array.from(new Uint8Array(digest))
      .slice(0, 4)
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase();
    return `SR-NITR-${hex}`;
  }
  return 'SR-NITR-DEMO';
}
