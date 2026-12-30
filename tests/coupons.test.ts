import { describe, expect, test } from 'vitest';
import { applyCoupon, findCoupon } from '../src/coupons';
import type { Coupon } from '../src/types';

describe('R4 findCoupon', () => {
  // R4: outer spaces and letter case are ignored.
  test.each([
    { typedCode: 'SAVE10', expected: 'SAVE10', reason: 'an exact match' },
    { typedCode: '  FLAT50 ', expected: 'FLAT50', reason: 'surrounded by spaces' },
    { typedCode: 'sAvE20', expected: 'SAVE20', reason: 'in mixed case' },
  ])('finds $expected when the typed code is $reason', ({ typedCode, expected }) => {
    expect(findCoupon(typedCode).code).toBe(expected);
  });

  test('rejects an unknown code with a message that includes the code', () => {
    // R4: the message starts with "Unknown coupon code" and includes the code
    expect(() => findCoupon('SAVE99')).toThrow(/^Unknown coupon code.*SAVE99/);
  });

  test('rejects an empty code as unknown', () => {
    // An empty text is not in the catalog of R4
    expect(() => findCoupon('')).toThrow(/^Unknown coupon code/);
  });
});

describe('R4 and R5 applyCoupon', () => {
  test('takes 10% of the amount left after the tier for SAVE10', () => {
    const discount = applyCoupon(935, 1100, findCoupon('SAVE10'));

    // Subtotal 1100 - 15% tier (165) = 935 left. 935 x 10 / 100 = 93.5
    expect(discount).toBe(93.5);
  });

  test('rounds a percent discount to 2 decimals', () => {
    const discount = applyCoupon(333.33, 333.33, findCoupon('SAVE10'));

    // 333.33 x 10 / 100 = 33.333, rounded = 33.33
    expect(discount).toBe(33.33);
  });

  test('allows SAVE20 when the subtotal before discounts is exactly 800', () => {
    const discount = applyCoupon(720, 800, findCoupon('SAVE20'));

    // Subtotal 800 meets the minimum although only 720 is left. 720 x 20 / 100 = 144
    expect(discount).toBe(144);
  });

  test('rejects SAVE20 below its minimum and names coupon, minimum and subtotal', () => {
    // Subtotal 799.99 is one piastre below 800. Left after the 10% tier: 799.99 - 80 = 719.99
    expect(() => applyCoupon(719.99, 799.99, findCoupon('SAVE20'))).toThrow(
      /SAVE20.*at least 800.*received 799\.99/,
    );
  });

  // R5: FLAT50 is 50, or the remaining amount if that is smaller.
  test.each([
    { remaining: 200, expected: 50 }, // 50 is smaller than 200
    { remaining: 50, expected: 50 }, // both are equal
    { remaining: 49.99, expected: 49.99 }, // only 49.99 is left to take
  ])('takes $expected for FLAT50 when $remaining is left', ({ remaining, expected }) => {
    expect(applyCoupon(remaining, remaining, findCoupon('FLAT50'))).toBe(expected);
  });
});

describe('R11 no side effects on coupons', () => {
  test('leaves the coupon unchanged when FLAT50 is only partly used', () => {
    const coupon: Coupon = { kind: 'fixed', code: 'FLAT50', amountOff: 50, minimumSubtotal: 0 };

    applyCoupon(30, 30, coupon);

    // Only 30 of the 50 is used, but the coupon itself is still worth 50
    expect(coupon).toEqual({ kind: 'fixed', code: 'FLAT50', amountOff: 50, minimumSubtotal: 0 });
  });
});
