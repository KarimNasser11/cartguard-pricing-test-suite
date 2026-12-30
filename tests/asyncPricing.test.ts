import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { fetchCoupon, priceOrder } from '../src/order';
import { aCartItem, aWorkedExampleCart } from './builders';
import { clearPricingEnv } from './pricingEnv';

let restorePricingEnv: () => void;

// Fake timers replace the real clock, so the simulated 50 ms wait passes instantly and
// always in the same way. runAllTimersAsync lets every pending wait finish.
beforeEach(() => {
  restorePricingEnv = clearPricingEnv();
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
  restorePricingEnv();
});

describe('R10 fetchCoupon', () => {
  test('resolves with the coupon for a known code', async () => {
    const lookup = fetchCoupon('save10');
    await vi.runAllTimersAsync();

    const coupon = await lookup;

    // R4: letter case is ignored, so save10 finds SAVE10
    expect(coupon.code).toBe('SAVE10');
  });

  test('is still waiting for the catalog service after 40 ms', async () => {
    let hasAnswered = false;
    const lookup = fetchCoupon('SAVE10').then(() => {
      hasAnswered = true;
    });

    await vi.advanceTimersByTimeAsync(40);

    // R10: the wait is about 50 ms, so there is no answer yet at 40 ms
    expect(hasAnswered).toBe(false);
    await vi.runAllTimersAsync();
    await lookup;
  });

  test('has answered after 100 ms', async () => {
    let hasAnswered = false;
    const lookup = fetchCoupon('SAVE10').then(() => {
      hasAnswered = true;
    });

    await vi.advanceTimersByTimeAsync(100);

    // R10: the wait is about 50 ms, so the answer has arrived well before 100 ms
    expect(hasAnswered).toBe(true);
    await lookup;
  });

  test('rejects with the unknown-code error', async () => {
    // The expectation is attached first, so the rejection is handled when the timer fires
    const expectation = expect(fetchCoupon('SAVE99')).rejects.toThrow(
      /^Unknown coupon code.*SAVE99/,
    );
    await vi.runAllTimersAsync();

    await expectation;
  });
});

describe('R10 priceOrder', () => {
  test('resolves with the breakdown of the worked example', async () => {
    const pricing = priceOrder(aWorkedExampleCart(), 'SAVE10');
    await vi.runAllTimersAsync();

    const order = await pricing;

    // Same working as the R8 worked example: 1100 - 165 - 93.5 = 841.5, vat 117.81, total 959.31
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

  test('resolves without a coupon', async () => {
    const order = await priceOrder([aCartItem({ unitPrice: 250, quantity: 2 })]);

    // subtotal 500 - tier 50 = 450, vat 63, shipping 50, total 563
    expect(order.total).toBe(563);
  });

  test('resolves with a total of 0 for an empty cart even with a coupon code', async () => {
    // R8 and R10: an empty cart costs 0, the same as calculateOrder gives for these inputs
    const expectation = expect(priceOrder([], 'SAVE20')).resolves.toMatchObject({ total: 0 });
    await vi.runAllTimersAsync();

    await expectation;
  });

  test('rejects an unknown coupon code', async () => {
    const expectation = expect(priceOrder(aWorkedExampleCart(), 'SAVE99')).rejects.toThrow(
      /^Unknown coupon code.*SAVE99/,
    );
    await vi.runAllTimersAsync();

    await expectation;
  });

  test('rejects an empty coupon code instead of ignoring it', async () => {
    // R4 and R10: an empty text is not in the catalog, so the lookup rejects it
    const expectation = expect(priceOrder(aWorkedExampleCart(), '')).rejects.toThrow(
      /^Unknown coupon code/,
    );
    await vi.runAllTimersAsync();

    await expectation;
  });

  test('rejects SAVE20 below its minimum', async () => {
    const cart = [aCartItem({ unitPrice: 799.99 })];

    // R4: 799.99 is one piastre below the minimum of 800
    const expectation = expect(priceOrder(cart, 'SAVE20')).rejects.toThrow(
      /SAVE20.*at least 800.*received 799\.99/,
    );
    await vi.runAllTimersAsync();

    await expectation;
  });
});
