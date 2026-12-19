/**
 * Integer paise money helpers.
 * All currency math stays in integer paise and basis points (bps).
 * formatINR() is the sole conversion point from paise to rupee strings.
 */

export function assertNonNegativeInt(value: number, label: string): number {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new RangeError(`${label} must be a non-negative safe integer (got ${value})`);
  }
  return value;
}

/**
 * Half-up rounding of `amount * bps / 10000` at the line-item level.
 */
export function roundBps(amountPaise: number, bps: number): number {
  assertNonNegativeInt(amountPaise, 'amountPaise');
  assertNonNegativeInt(bps, 'bps');
  return Math.round((amountPaise * bps) / 10000);
}

/**
 * Floor of `amount * bps / 10000`.
 */
export function floorBps(amountPaise: number, bps: number): number {
  assertNonNegativeInt(amountPaise, 'amountPaise');
  assertNonNegativeInt(bps, 'bps');
  return Math.floor((amountPaise * bps) / 10000);
}

export interface FormatINROptions {
  decimals?: 0 | 2;
  showSymbol?: boolean;
}

/**
 * Converts integer paise to a formatted INR string (the only place paise become rupees).
 */
export function formatINR(paise: number, options: FormatINROptions = {}): string {
  if (!Number.isSafeInteger(paise)) {
    throw new RangeError(`paise must be a safe integer (got ${paise})`);
  }
  const { decimals = 2, showSymbol = true } = options;
  const isNegative = paise < 0;
  const absPaise = Math.abs(paise);
  const rupees = absPaise / 100;
  const formatted = new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(rupees);
  const prefix = `${isNegative ? '-' : ''}${showSymbol ? '₹' : ''}`;
  return `${prefix}${formatted}`;
}
