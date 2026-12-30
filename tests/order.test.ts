import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import { calculateOrder, shippingFee } from '../src/order';
import { aCartItem, aWorkedExampleCart } from './builders';
import { clearPricingEnv } from './pricingEnv';

let restorePricingEnv: () => void;

beforeEach(() => {
  restorePricingEnv = clearPricingEnv();
});

afterEach(() => {
  restorePricingEnv();
});

describe('R5 order of discounts', () => {
  test('takes the coupon from the amount left after the tier discount', () => {
    const order = calculateOrder(aWorkedExampleCart(), 'SAVE10');

    // Tier first: 1100 x 15% = 165, 935 left. Coupon: 935 x 10% = 93.5 (not 1100 x 10% = 110)
    expect(order.couponDiscount).toBe(93.5);
  });

  test('never lets FLAT50 take the discounted amount below 0', () => {
    const order = calculateOrder([aCartItem({ unitPrice: 30 })], 'FLAT50');

    // Subtotal 30, no tier. FLAT50 takes only the 30 that is left: 30 - 30 = 0
    expect(order.discountedAmount).toBe(0);
  });

  test('checks the SAVE20 minimum against the subtotal before discounts', () => {
    const order = calculateOrder([aCartItem({ unitPrice: 800 })], 'SAVE20');

    // Subtotal 800 meets the minimum. Tier 10% = 80, 720 left, coupon 720 x 20% = 144
    expect(order.couponDiscount).toBe(144);
  });
});

describe('R6 VAT', () => {
  test('is 14% of the discounted amount by default', () => {
    const order = calculateOrder(aWorkedExampleCart(), 'SAVE10');

    // Discounted 841.5 (935 - 93.5). 841.5 x 0.14 = 117.81
    expect(order.vat).toBe(117.81);
  });

  test('does not include shipping', () => {
    const order = calculateOrder([aCartItem({ unitPrice: 100 })]);

    // 100 x 0.14 = 14. Taxing the 50 shipping as well would give 150 x 0.14 = 21
    expect(order.vat).toBe(14);
  });

  test('is rounded to 2 decimals', () => {
    const order = calculateOrder([aCartItem({ unitPrice: 99.99 })]);

    // 99.99 x 0.14 = 13.9986, rounded = 14
    expect(order.vat).toBe(14);
  });

  test('uses the VAT_RATE from the environment', () => {
    process.env.VAT_RATE = '0.05';

    const order = calculateOrder([aCartItem({ unitPrice: 100 })]);

    // 100 x 0.05 = 5
    expect(order.vat).toBe(5);
  });
});

describe('R7 shippingFee', () => {
  // R7: free for an empty cart or from the threshold upward, otherwise 50.
  test.each([
    { amount: 499.99, itemCount: 1, threshold: 500, expected: 50 }, // last value that pays
    { amount: 500, itemCount: 1, threshold: 500, expected: 0 }, // the threshold itself is free
    { amount: 500, itemCount: 1, threshold: 750, expected: 50 }, // another threshold is respected
    { amount: 0, itemCount: 0, threshold: 500, expected: 0 }, // empty cart
    { amount: 0, itemCount: 1, threshold: 500, expected: 50 }, // fully discounted, still shipped
  ])(
    'is $expected for $itemCount item(s) worth $amount with a threshold of $threshold',
    ({ amount, itemCount, threshold, expected }) => {
      expect(shippingFee(amount, itemCount, threshold)).toBe(expected);
    },
  );

  test('uses the FREE_SHIPPING_THRESHOLD from the environment', () => {
    process.env.FREE_SHIPPING_THRESHOLD = '100';

    const order = calculateOrder([aCartItem({ unitPrice: 100 })]);

    // Discounted amount 100 reaches the threshold of 100, so shipping is 0
    expect(order.shipping).toBe(0);
  });
});

describe('R8 calculateOrder', () => {
  test('returns the full breakdown of the worked example', () => {
    const order = calculateOrder(aWorkedExampleCart(), 'SAVE10');

    // subtotal          250 x 2 + 600 x 1 = 1100
    // tierDiscount      1100 x 15 / 100 = 165, 935 left
    // couponDiscount    935 x 10 / 100 = 93.5
    // discountedAmount  1100 - 165 - 93.5 = 841.5
    // vat               841.5 x 0.14 = 117.81
    // shipping          841.5 >= 500, so 0
    // total             841.5 + 117.81 + 0 = 959.31
    expect(order).toEqual({
      subtotal: 1100,
      tierDiscount: 165,
      couponDiscount: 93.5,
      discountedAmount: 841.5,
      vat: 117.81,
      shipping: 0,
      total: 959.31,
    });
  });

  test('charges shipping when a subtotal of exactly 500 drops to 450 after the tier', () => {
    const order = calculateOrder([aCartItem({ unitPrice: 250, quantity: 2 })]);

    // subtotal 500, tier 500 x 10 / 100 = 50, discounted 450
    // vat 450 x 0.14 = 63, shipping 50 because 450 < 500, total 450 + 63 + 50 = 563
    expect(order).toEqual({
      subtotal: 500,
      tierDiscount: 50,
      couponDiscount: 0,
      discountedAmount: 450,
      vat: 63,
      shipping: 50,
      total: 563,
    });
  });

  test('ships free when the discounts leave exactly 500', () => {
    const order = calculateOrder([aCartItem({ unitPrice: 611.11 })], 'FLAT50');

    // subtotal 611.11, tier 61.111 -> 61.11, 550 left, FLAT50 50, discounted 500
    // vat 500 x 0.14 = 70, shipping 0 because 500 >= 500, total 500 + 70 + 0 = 570
    expect(order).toEqual({
      subtotal: 611.11,
      tierDiscount: 61.11,
      couponDiscount: 50,
      discountedAmount: 500,
      vat: 70,
      shipping: 0,
      total: 570,
    });
  });

  test('rounds the discounted amount to 2 decimals', () => {
    const order = calculateOrder([aCartItem({ unitPrice: 69.99 })], 'SAVE10');

    // Coupon 69.99 x 10 / 100 = 6.999 -> 7. 69.99 - 7 = 62.99
    // (floating point alone gives 62.989999999999995)
    expect(order.discountedAmount).toBe(62.99);
  });

  test('rounds the total to 2 decimals', () => {
    const order = calculateOrder([aCartItem({ unitPrice: 19.99 })]);

    // vat 19.99 x 0.14 = 2.7986 -> 2.80, shipping 50, total 19.99 + 2.80 + 50 = 72.79
    expect(order.total).toBe(72.79);
  });

  test('returns 0 for every field of an empty cart', () => {
    const order = calculateOrder([]);

    // R8: an empty cart returns 0 for every field, shipping included
    expect(order).toEqual({
      subtotal: 0,
      tierDiscount: 0,
      couponDiscount: 0,
      discountedAmount: 0,
      vat: 0,
      shipping: 0,
      total: 0,
    });
  });

  test('returns 0 for every field of an empty cart even with a coupon code', () => {
    // SAVE20 needs a subtotal of 800, so looking it up for an empty cart would throw
    const order = calculateOrder([], 'SAVE20');

    // R8: an empty cart returns 0 for every field, whatever the coupon code is
    expect(order).toEqual({
      subtotal: 0,
      tierDiscount: 0,
      couponDiscount: 0,
      discountedAmount: 0,
      vat: 0,
      shipping: 0,
      total: 0,
    });
  });

  test('rejects an unknown coupon code', () => {
    // R4: the unknown-code error reaches the caller
    expect(() => calculateOrder(aWorkedExampleCart(), 'SAVE99')).toThrow(
      /^Unknown coupon code.*SAVE99/,
    );
  });

  test('rejects an empty coupon code instead of ignoring it', () => {
    // R4: an empty text is not in the catalog. Only an omitted code means "no coupon"
    expect(() => calculateOrder(aWorkedExampleCart(), '')).toThrow(/^Unknown coupon code/);
  });

  test('rejects SAVE20 when the subtotal is 799.99', () => {
    const cart = [aCartItem({ unitPrice: 799.99 })];

    // R4: one piastre below the minimum of 800
    expect(() => calculateOrder(cart, 'SAVE20')).toThrow(/SAVE20.*at least 800.*received 799\.99/);
  });
});

describe('R11 no side effects', () => {
  test('leaves the items array and its items unchanged', () => {
    // Not sorted by sku, price or quantity, so any reordering shows
    const cart = [
      aCartItem({ sku: 'MOUSE', unitPrice: 250, quantity: 2 }),
      aCartItem({ sku: 'KEYBOARD', unitPrice: 600, quantity: 1 }),
      aCartItem({ sku: 'CABLE', unitPrice: 300, quantity: 1 }),
    ];

    calculateOrder(cart, 'SAVE10');

    // The same three lines in the same order as arranged above
    expect(cart).toEqual([
      { sku: 'MOUSE', unitPrice: 250, quantity: 2 },
      { sku: 'KEYBOARD', unitPrice: 600, quantity: 1 },
      { sku: 'CABLE', unitPrice: 300, quantity: 1 },
    ]);
  });
});
