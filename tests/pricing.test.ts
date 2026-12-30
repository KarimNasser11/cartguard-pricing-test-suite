import { describe, expect, test } from 'vitest';
import { lineTotal, subtotal, tierDiscountPercent } from '../src/pricing';
import { aCartItem, aWorkedExampleCart } from './builders';

describe('R1 lineTotal', () => {
  test('multiplies the unit price by the quantity', () => {
    const item = aCartItem({ unitPrice: 250, quantity: 2 });

    const result = lineTotal(item);

    // 250 x 2 = 500
    expect(result).toBe(500);
  });

  test('rounds half a piastre up to 2 decimals', () => {
    const item = aCartItem({ unitPrice: 1.005, quantity: 1 });

    const result = lineTotal(item);

    // 1.005 x 1 = 1.005, half up at 2 decimals = 1.01
    expect(result).toBe(1.01);
  });

  test('accepts the smallest valid quantity, 1', () => {
    const item = aCartItem({ unitPrice: 19.99, quantity: 1 });

    const result = lineTotal(item);

    // 19.99 x 1 = 19.99
    expect(result).toBe(19.99);
  });

  test('accepts the smallest valid unit price, 0', () => {
    const item = aCartItem({ unitPrice: 0, quantity: 3 });

    const result = lineTotal(item);

    // 0 x 3 = 0
    expect(result).toBe(0);
  });

  // R1: a quantity that is not a whole number of 1 or more is a RangeError that names
  // the sku, the rule and the value received.
  test.each([
    { quantity: 0, reason: 'just below the minimum' },
    { quantity: -1, reason: 'negative' },
    { quantity: 1.5, reason: 'not a whole number' },
    { quantity: Number.NaN, reason: 'not a number' },
  ])('rejects quantity $quantity because it is $reason', ({ quantity }) => {
    const item = aCartItem({ sku: 'MOUSE', quantity });

    expect(() => lineTotal(item)).toThrow(
      new RangeError(
        `Invalid quantity for sku "MOUSE": expected a whole number of 1 or more, received ${quantity}`,
      ),
    );
  });

  // R1: a unit price that is not a finite number of 0 or more is a RangeError that names
  // the sku, the rule and the value received.
  test.each([
    { unitPrice: -0.01, reason: 'just below the minimum' },
    { unitPrice: Number.NaN, reason: 'not a number' },
    { unitPrice: Number.POSITIVE_INFINITY, reason: 'not finite' },
  ])('rejects unit price $unitPrice because it is $reason', ({ unitPrice }) => {
    const item = aCartItem({ sku: 'KEYBOARD', unitPrice });

    expect(() => lineTotal(item)).toThrow(
      new RangeError(
        `Invalid unitPrice for sku "KEYBOARD": expected a finite number of 0 or more, received ${unitPrice}`,
      ),
    );
  });
});

describe('R2 subtotal', () => {
  test('adds the line totals of every item', () => {
    const cart = aWorkedExampleCart();

    const result = subtotal(cart);

    // 250 x 2 + 600 x 1 = 500 + 600 = 1100
    expect(result).toBe(1100);
  });

  test('rounds the sum, so decimal prices do not drift', () => {
    const cart = [aCartItem({ unitPrice: 0.1 }), aCartItem({ unitPrice: 0.2 })];

    const result = subtotal(cart);

    // 0.10 + 0.20 = 0.30 (floating point alone gives 0.30000000000000004)
    expect(result).toBe(0.3);
  });

  test('gives 0 for an empty cart', () => {
    const result = subtotal([]);

    // R2: an empty cart gives 0
    expect(result).toBe(0);
  });

  test('rejects a cart that contains an invalid item', () => {
    const cart = [aCartItem(), aCartItem({ sku: 'BROKEN', quantity: 0 })];

    // R1 applies to every line, so the message names the invalid one
    expect(() => subtotal(cart)).toThrow(/"BROKEN".*received 0/);
  });
});

describe('R3 tierDiscountPercent', () => {
  // Expected values are read from R3: below 500 is 0, 500 to below 1000 is 10, from 1000 is 15.
  test.each([
    { amount: 0, expected: 0 }, // lowest possible subtotal
    { amount: 499.99, expected: 0 }, // last value below the first limit
    { amount: 500, expected: 10 }, // the first limit belongs to the 10% tier
    { amount: 999.99, expected: 10 }, // last value below the second limit
    { amount: 1000, expected: 15 }, // the second limit belongs to the 15% tier, not 10 + 15
  ])('gives $expected% for a subtotal of $amount', ({ amount, expected }) => {
    expect(tierDiscountPercent(amount)).toBe(expected);
  });
});
