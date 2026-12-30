import type { PricingConfig } from './types';

const defaultVatRate = 0.14;
const defaultFreeShippingThreshold = 500;

function readNonNegativeNumber(variableName: string, defaultValue: number): number {
  const text = process.env[variableName];
  if (text === undefined || text === '') return defaultValue;

  // Number('   ') is 0, so text that holds only spaces has to be rejected explicitly.
  const value = text.trim() === '' ? Number.NaN : Number(text);
  if (!Number.isFinite(value) || value < 0) {
    throw new Error(`Invalid ${variableName}: expected a number of 0 or more, received "${text}"`);
  }
  return value;
}

/** R9: reads process.env on every call, so a changed variable takes effect at once. */
export function readPricingConfig(): PricingConfig {
  const vatRate = readNonNegativeNumber('VAT_RATE', defaultVatRate);
  if (vatRate > 1) {
    throw new Error(
      `Invalid VAT_RATE: expected a number from 0 to 1, received "${process.env.VAT_RATE}"`,
    );
  }
  return {
    vatRate,
    freeShippingThreshold: readNonNegativeNumber(
      'FREE_SHIPPING_THRESHOLD',
      defaultFreeShippingThreshold,
    ),
  };
}
