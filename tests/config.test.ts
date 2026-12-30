import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import { readPricingConfig } from '../src/config';
import { clearPricingEnv } from './pricingEnv';

describe('R9 readPricingConfig', () => {
  let restorePricingEnv: () => void;

  beforeEach(() => {
    restorePricingEnv = clearPricingEnv();
  });

  afterEach(() => {
    restorePricingEnv();
  });

  test('uses the defaults when both variables are missing', () => {
    const config = readPricingConfig();

    // R9: VAT_RATE defaults to 0.14 and FREE_SHIPPING_THRESHOLD to 500
    expect(config).toEqual({ vatRate: 0.14, freeShippingThreshold: 500 });
  });

  test('uses the defaults when both variables are empty', () => {
    process.env.VAT_RATE = '';
    process.env.FREE_SHIPPING_THRESHOLD = '';

    const config = readPricingConfig();

    // R9: an empty variable uses the default, 0.14 and 500
    expect(config).toEqual({ vatRate: 0.14, freeShippingThreshold: 500 });
  });

  test('uses valid overrides', () => {
    process.env.VAT_RATE = '0.05';
    process.env.FREE_SHIPPING_THRESHOLD = '750';

    const config = readPricingConfig();

    // The numbers written in the two variables above
    expect(config).toEqual({ vatRate: 0.05, freeShippingThreshold: 750 });
  });

  test('sees a variable that changes between two calls', () => {
    process.env.VAT_RATE = '0.05';
    readPricingConfig();
    process.env.VAT_RATE = '0.2';

    const secondConfig = readPricingConfig();

    // R9: read on every call, so the second value counts
    expect(secondConfig.vatRate).toBe(0.2);
  });

  // R9: only a negative VAT_RATE or one above 1 is out of range, so 0 and 1 are valid.
  test.each([
    { text: '0', expected: 0 },
    { text: '1', expected: 1 },
  ])('accepts the VAT_RATE limit $text', ({ text, expected }) => {
    process.env.VAT_RATE = text;

    expect(readPricingConfig().vatRate).toBe(expected);
  });

  // R9: the error names the variable and the text received.
  test.each([
    { variable: 'VAT_RATE', text: 'abc', reason: 'not a number' },
    { variable: 'VAT_RATE', text: '   ', reason: 'only spaces' },
    { variable: 'VAT_RATE', text: '-0.01', reason: 'negative' },
    { variable: 'VAT_RATE', text: '1.01', reason: 'above 1' },
    { variable: 'FREE_SHIPPING_THRESHOLD', text: '500 EGP', reason: 'not a number' },
    { variable: 'FREE_SHIPPING_THRESHOLD', text: '-1', reason: 'negative' },
  ])('rejects $variable "$text" because it is $reason', ({ variable, text }) => {
    process.env[variable] = text;

    expect(() => readPricingConfig()).toThrow(
      new RegExp(`Invalid ${variable}: expected a number.*received "${text}"`),
    );
  });
});
