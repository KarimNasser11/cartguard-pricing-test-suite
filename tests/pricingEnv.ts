const pricingVariables = ['VAT_RATE', 'FREE_SHIPPING_THRESHOLD'] as const;

/**
 * Removes the pricing variables from process.env, so a test starts from the defaults
 * whatever the machine has set. Returns the function that puts the original values back.
 */
export function clearPricingEnv(): () => void {
  const originalValues = pricingVariables.map((name) => [name, process.env[name]] as const);
  for (const name of pricingVariables) delete process.env[name];

  return () => {
    for (const [name, value] of originalValues) {
      // Assigning undefined would store the text "undefined", so an unset variable is deleted.
      if (value === undefined) delete process.env[name];
      else process.env[name] = value;
    }
  };
}
