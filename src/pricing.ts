import type { CartItem } from './types';

/**
 * Rounds an amount to 2 decimals, half up.
 * toPrecision(15) first drops binary noise: 1.005 * 100 is 100.49999999999999 in
 * floating point, and rounding that directly would give 1.00 instead of 1.01.
 */
export function round2(amount: number): number {
  return Math.round(Number((amount * 100).toPrecision(15))) / 100;
}

/** R1: unitPrice x quantity rounded to 2 decimals, with both inputs validated. */
export function lineTotal(item: CartItem): number {
  if (!Number.isInteger(item.quantity) || item.quantity < 1) {
    throw new RangeError(
      `Invalid quantity for sku "${item.sku}": expected a whole number of 1 or more, received ${item.quantity}`,
    );
  }
  if (!Number.isFinite(item.unitPrice) || item.unitPrice < 0) {
    throw new RangeError(
      `Invalid unitPrice for sku "${item.sku}": expected a finite number of 0 or more, received ${item.unitPrice}`,
    );
  }
  return round2(item.unitPrice * item.quantity);
}

/** R2: the sum of all line totals rounded to 2 decimals. */
export function subtotal(items: readonly CartItem[]): number {
  return round2(items.reduce((sum, item) => sum + lineTotal(item), 0));
}

/** R3: the single tier that applies to a subtotal. Tiers never add together. */
export function tierDiscountPercent(subtotalAmount: number): number {
  if (subtotalAmount >= 1000) return 15;
  if (subtotalAmount >= 500) return 10;
  return 0;
}
