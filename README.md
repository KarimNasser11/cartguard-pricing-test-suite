# CartGuard Pricing Test Suite

The pricing engine of Nile Gadgets, a fictional online store, and the Vitest suite that protects it. The engine calculates line totals, tier discounts, coupons, VAT and shipping. The suite has 79 test cases. It was checked by seeding faults into the engine, first 22 planned faults and later 21 more in a second review. It catches all of them except two that do not change any result.

> This is a reference solution for Course 2, Programming Foundations for QA Automation (TypeScript & Git). See [AI use](#ai-use) for how it was made.

## Install and run

You need Node.js 22.12 or newer and npm. The project was built and tested with Node.js 24.20.0 on Windows 11.

```bash
git clone https://github.com/KarimNasser11/cartguard-pricing-test-suite.git
cd cartguard-pricing-test-suite
npm install
npm test
npm run typecheck
```

`npm test` runs the whole suite in about a second. `npm run typecheck` prints no errors. To run one file alone:

```bash
npx vitest run tests/pricing.test.ts
```

No `.env` file is needed, because the tests set `process.env` themselves. `.env.example` lists the two variables that the engine reads.

## What is where

| Path | Content |
|---|---|
| `src/types.ts` | Types for cart items, coupons, configuration and the order breakdown |
| `src/pricing.ts` | Rounding, line total, subtotal and tier discount |
| `src/coupons.ts` | Coupon catalog, lookup and discount |
| `src/config.ts` | VAT rate and free-shipping threshold from the environment |
| `src/order.ts` | Shipping, the order breakdown and the async functions |
| `tests/builders.ts` | `aCartItem(overrides)` and the worked example cart |
| `tests/pricingEnv.ts` | Clears the pricing variables for a test and restores them afterwards |
| `REQUIREMENTS.md` | R1 to R11 from the brief, and how open cases were interpreted |
| `fault-log.md` | Every seeded fault, its prediction and its result |

## Requirement-to-test traceability

Names in quotes are test names. A row of a `test.each` table is described by its values.

| Requirement | Normal cases | Boundary and invalid cases | File |
|---|---|---|---|
| R1 Line total | "multiplies the unit price by the quantity", "rounds half a piastre up to 2 decimals" | Quantity 1 and price 0 accepted. Quantity 0, -1, 1.5 and NaN rejected. Price -0.01, NaN and Infinity rejected | `pricing.test.ts` |
| R2 Subtotal | "adds the line totals of every item", "rounds the sum, so decimal prices do not drift" | "gives 0 for an empty cart", "rejects a cart that contains an invalid item" | `pricing.test.ts` |
| R3 Tier discount | Subtotal 0 | Subtotals 499.99, 500, 999.99 and 1000 | `pricing.test.ts` |
| R4 Coupons | Codes found by exact match, with spaces and in mixed case. "takes 10% of the amount left after the tier for SAVE10" | "allows SAVE20 when the subtotal before discounts is exactly 800", "rejects SAVE20 below its minimum and names coupon, minimum and subtotal", "rejects an unknown code with a message that includes the code", "rejects an empty code as unknown" | `coupons.test.ts` |
| R5 Order of discounts | "takes the coupon from the amount left after the tier discount", "checks the SAVE20 minimum against the subtotal before discounts" | FLAT50 with 200, 50 and 49.99 left. "never lets FLAT50 take the discounted amount below 0" | `order.test.ts`, `coupons.test.ts` |
| R6 VAT | "is 14% of the discounted amount by default", "uses the VAT_RATE from the environment" | "does not include shipping", "is rounded to 2 decimals" | `order.test.ts` |
| R7 Shipping | "uses the FREE_SHIPPING_THRESHOLD from the environment", threshold 750 | Amounts 499.99 and 500, an empty cart, an amount of 0 with one item | `order.test.ts` |
| R8 Order breakdown | "returns the full breakdown of the worked example" (total 959.31), "rounds the discounted amount to 2 decimals", "rounds the total to 2 decimals" | "charges shipping when a subtotal of exactly 500 drops to 450 after the tier" (total 563), "ships free when the discounts leave exactly 500", "returns 0 for every field of an empty cart", "returns 0 for every field of an empty cart even with a coupon code", "rejects an unknown coupon code", "rejects an empty coupon code instead of ignoring it", "rejects SAVE20 when the subtotal is 799.99" | `order.test.ts` |
| R9 Configuration | "uses the defaults when both variables are missing", "uses valid overrides", "sees a variable that changes between two calls" | "uses the defaults when both variables are empty". VAT_RATE 0 and 1 accepted. Text, spaces, negative numbers and a VAT_RATE of 1.01 rejected | `config.test.ts` |
| R10 Async pricing | "resolves with the coupon for a known code", "resolves with the breakdown of the worked example", "resolves without a coupon" | "is still waiting for the catalog service after 40 ms", "has answered after 100 ms", "resolves with a total of 0 for an empty cart even with a coupon code", "rejects with the unknown-code error", "rejects an unknown coupon code", "rejects an empty coupon code instead of ignoring it", "rejects SAVE20 below its minimum" | `asyncPricing.test.ts` |
| R11 No side effects | "leaves the items array and its items unchanged" | "leaves the coupon unchanged when FLAT50 is only partly used" | `order.test.ts`, `coupons.test.ts` |

## Fault log summary

| | Faults that count | Killed | Survived | Mutation score |
|---|---|---|---|---|
| Before strengthening | 21 | 18 | 3 | 85.7% |
| After strengthening | 21 | 21 | 0 | 100% |

22 faults were seeded. One is an equivalent mutant, which no test can catch, so it is not counted. The three survivors were a missing rounding of the subtotal, a missing rounding of the total and a removed wait in `fetchCoupon`. Each is now caught by a new test.

A second review with 21 other faults found four more gaps, which are also closed: the rounding of the discounted amount, an empty coupon code in `calculateOrder` and in `priceOrder`, and a wait that is much too long. These faults are listed separately and do not change the score above. Details are in [fault-log.md](fault-log.md).

## Pull requests

| Pull request | Branch | Content |
|---|---|---|
| [#1](https://github.com/KarimNasser11/cartguard-pricing-test-suite/pull/1) | `feature/pricing-engine` | The engine for R1 to R11 |
| [#2](https://github.com/KarimNasser11/cartguard-pricing-test-suite/pull/2) | `test/core-suite` | The first 69 test cases |
| [#3](https://github.com/KarimNasser11/cartguard-pricing-test-suite/pull/3) | `test/fault-seeding` | The fault log and 4 new tests |
| [#4](https://github.com/KarimNasser11/cartguard-pricing-test-suite/pull/4) | `docs/readme-and-ai-verification` | This README, the AI verification, the review round and 2 new tests |
| [#5](https://github.com/KarimNasser11/cartguard-pricing-test-suite/pull/5) | `test/review-gaps` | A second review with 21 more faults, and 4 new tests |

The review was a **self-review**. No second person has reviewed the pull requests. Its comment on [#4](https://github.com/KarimNasser11/cartguard-pricing-test-suite/pull/4) was fixed with follow-up commits on the same branch.

## AI use

The AI assistant Claude Code wrote this reference solution at the request of the course instructor: the engine, the tests, the fault log, this README and the review comment. It was given the project brief and used only fake data.

Its tests were not trusted because they passed. They were compared with the requirements, and faults were seeded to see whether they could fail. This is what was wrong and how it was corrected:

| What the AI got wrong | How it was found | Correction |
|---|---|---|
| No test noticed a missing `round2` on the subtotal or on the total | Faults F12 and F14 survived | Added a 0.10 + 0.20 cart and a total of 72.79 |
| The async tests also passed when the 50 ms wait was removed | Fault F20 survived | Added a test that there is no answer yet after 40 ms |
| No test checked that a coupon object stays unchanged (R11) | Fault F21 was caught only by luck, by an unrelated R8 test | Added a test that compares the coupon before and after |
| `REQUIREMENTS.md` claimed that an empty cart with a coupon code was tested, but it was not | Self-review of pull request 4 | Added two tests with SAVE20, and checked both with a seeded fault. A SAVE10 test would have passed with the fault |
| `REQUIREMENTS.md` also claimed that an empty coupon code was tested, but only `findCoupon` was, not the two order functions | Faults N06 and N07 survived in the second review | Added a test for `calculateOrder` and one for `priceOrder` |

If you are a student, your own statement has to describe your own use of AI.

## Known limitations

- The coupon catalog is simulated with a short delay. The async tests prove waiting and rejection handling, not real network behaviour.
- The engine has one currency (EGP), no coupon expiry dates and no concurrency.
- `round2` handles normal shop prices. Amounts with more than 15 significant digits are not covered.
- The faults were chosen by hand, so a score of 100% covers only the faults that somebody thought of.
- The suite was run on Windows only. Nothing in it is specific to Windows, but macOS and Linux were not tried.
