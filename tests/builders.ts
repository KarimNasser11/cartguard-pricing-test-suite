import type { CartItem } from '../src/types';

/** A new, valid cart line on every call. Override only what the test cares about. */
export function aCartItem(overrides: Partial<CartItem> = {}): CartItem {
  return { sku: 'TEST-SKU', unitPrice: 100, quantity: 1, ...overrides };
}

/** The worked example of the brief: Mouse 250 x 2 and Keyboard 600 x 1, subtotal 1100. */
export function aWorkedExampleCart(): CartItem[] {
  return [
    aCartItem({ sku: 'MOUSE', unitPrice: 250, quantity: 2 }),
    aCartItem({ sku: 'KEYBOARD', unitPrice: 600, quantity: 1 }),
  ];
}
