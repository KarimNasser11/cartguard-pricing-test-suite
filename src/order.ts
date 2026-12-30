import { readPricingConfig } from './config';
import { applyCoupon, findCoupon } from './coupons';
import { round2, subtotal, tierDiscountPercent } from './pricing';
import type { CartItem, Coupon, OrderBreakdown } from './types';

const standardShippingFee = 50;
const couponLookupDelayMs = 50;

/** R7: discountedAmount is the amount after all discounts and before VAT. */
export function shippingFee(
  discountedAmount: number,
  itemCount: number,
  freeShippingThreshold: number,
): number {
  if (itemCount === 0) return 0;
  return discountedAmount >= freeShippingThreshold ? 0 : standardShippingFee;
}

/** R5, R6 and R8: tier discount first, then the coupon, then VAT and shipping. */
function buildBreakdown(items: readonly CartItem[], coupon?: Coupon): OrderBreakdown {
  const { vatRate, freeShippingThreshold } = readPricingConfig();

  const subtotalAmount = subtotal(items);
  const tierDiscount = round2((subtotalAmount * tierDiscountPercent(subtotalAmount)) / 100);
  const amountAfterTier = round2(subtotalAmount - tierDiscount);
  const couponDiscount =
    coupon === undefined ? 0 : applyCoupon(amountAfterTier, subtotalAmount, coupon);
  const discountedAmount = round2(amountAfterTier - couponDiscount);

  const vat = round2(discountedAmount * vatRate);
  const shipping = shippingFee(discountedAmount, items.length, freeShippingThreshold);
  const total = round2(discountedAmount + vat + shipping);

  return { subtotal: subtotalAmount, tierDiscount, couponDiscount, discountedAmount, vat, shipping, total };
}

/** R8: an empty cart has nothing to discount, so its coupon code is not looked up. */
export function calculateOrder(items: readonly CartItem[], couponCode?: string): OrderBreakdown {
  if (items.length === 0 || couponCode === undefined) return buildBreakdown(items);
  return buildBreakdown(items, findCoupon(couponCode));
}

/** R10: simulates a coupon catalog service that answers after a short wait. */
export async function fetchCoupon(code: string): Promise<Coupon> {
  await new Promise((resolve) => setTimeout(resolve, couponLookupDelayMs));
  return findCoupon(code);
}

/** R10: the async twin of calculateOrder, with the coupon looked up through fetchCoupon. */
export async function priceOrder(
  items: readonly CartItem[],
  couponCode?: string,
): Promise<OrderBreakdown> {
  if (items.length === 0 || couponCode === undefined) return buildBreakdown(items);
  const coupon = await fetchCoupon(couponCode);
  return buildBreakdown(items, coupon);
}
