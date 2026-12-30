/** One cart line. Prices are in EGP. */
export interface CartItem {
  readonly sku: string;
  readonly unitPrice: number;
  readonly quantity: number;
}

export interface PercentCoupon {
  readonly kind: 'percent';
  readonly code: string;
  readonly percentOff: number;
  /** Lowest subtotal before discounts that allows the coupon. 0 means no minimum. */
  readonly minimumSubtotal: number;
}

export interface FixedCoupon {
  readonly kind: 'fixed';
  readonly code: string;
  readonly amountOff: number;
  /** Lowest subtotal before discounts that allows the coupon. 0 means no minimum. */
  readonly minimumSubtotal: number;
}

export type Coupon = PercentCoupon | FixedCoupon;

export interface PricingConfig {
  /** A fraction from 0 to 1, for example 0.14 for 14%. */
  readonly vatRate: number;
  /** Discounted amount in EGP from which shipping is free. */
  readonly freeShippingThreshold: number;
}

/** Every field is an amount in EGP. */
export interface OrderBreakdown {
  readonly subtotal: number;
  readonly tierDiscount: number;
  readonly couponDiscount: number;
  readonly discountedAmount: number;
  readonly vat: number;
  readonly shipping: number;
  readonly total: number;
}
