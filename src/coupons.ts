import { round2 } from './pricing';
import type { Coupon } from './types';

const couponCatalog: readonly Coupon[] = [
  { kind: 'percent', code: 'SAVE10', percentOff: 10, minimumSubtotal: 0 },
  { kind: 'percent', code: 'SAVE20', percentOff: 20, minimumSubtotal: 800 },
  { kind: 'fixed', code: 'FLAT50', amountOff: 50, minimumSubtotal: 0 },
];

/** R4: looks a coupon up by code, ignoring outer spaces and letter case. */
export function findCoupon(code: string): Coupon {
  const normalisedCode = code.trim().toUpperCase();
  const coupon = couponCatalog.find((candidate) => candidate.code === normalisedCode);
  if (coupon === undefined) {
    const knownCodes = couponCatalog.map((candidate) => candidate.code).join(', ');
    throw new Error(`Unknown coupon code: expected one of ${knownCodes}, received "${code}"`);
  }
  return coupon;
}

/**
 * R4 and R5: the coupon discount in EGP, taken from the amount left after the tier discount.
 * The minimum is checked against the subtotal before any discount.
 */
export function applyCoupon(
  amountAfterTier: number,
  subtotalBeforeDiscounts: number,
  coupon: Coupon,
): number {
  if (subtotalBeforeDiscounts < coupon.minimumSubtotal) {
    throw new Error(
      `Coupon ${coupon.code} cannot be used: expected a subtotal of at least ${coupon.minimumSubtotal}, received ${subtotalBeforeDiscounts}`,
    );
  }
  if (coupon.kind === 'percent') {
    return round2((amountAfterTier * coupon.percentOff) / 100);
  }
  return Math.min(coupon.amountOff, amountAfterTier);
}
