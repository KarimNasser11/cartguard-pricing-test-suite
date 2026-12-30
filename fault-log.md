# Fault log

22 faults were seeded in `src/` one at a time. **Mutation score: 18 of 21 (85.7%) before strengthening, 21 of 21 (100%) after.** One more fault, F22, is an equivalent mutant and is not counted.

## How each fault was run

1. Write down the test expected to fail.
2. Change one thing in `src/`, and confirm with `git diff` that it is the only change.
3. Run `npx vitest run` and read the failure messages.
4. Undo with `git restore`, and confirm that `git status` is clean before the next fault.

The steps were driven by a small local script, so that no step could be skipped. The script is not part of the repository. No fault was ever committed.

To reproduce the "before" results, check out the last commit of `test/core-suite` (69 tests). For the "after" results, use `test/fault-seeding` (73 tests).

## Faults, before strengthening

"Actual result" gives the counts and one of the failures.

| Id | Category | File and change | Breaks | Predicted to fail | Actual result | Status | Action |
|---|---|---|---|---|---|---|---|
| F01 | Boundary | `src/pricing.ts`, `tierDiscountPercent`: `>= 500` to `> 500` | R3 | R3 row for 500 | 3 failed, 66 passed. R3 gives 10% for a subtotal of 500: `expected +0 to be 10` | Killed | None needed |
| F02 | Boundary | `src/pricing.ts`, `tierDiscountPercent`: `>= 1000` to `> 1000` | R3 | R3 row for 1000 | 1 failed, 68 passed. R3 gives 15% for a subtotal of 1000: `expected 10 to be 15` | Killed | None needed |
| F03 | Boundary | `src/order.ts`, `shippingFee`: `>=` threshold to `>` | R7 | R7 row for 500 with threshold 500; "ships free when the discounts leave exactly 500" | 3 failed, 66 passed. R8 ships free when the discounts leave exactly 500: `expected { subtotal: 611.11, …(6) } to deeply equal { subtotal: 611.11, …(6) }` | Killed | None needed |
| F04 | Boundary | `src/coupons.ts`, `applyCoupon`: `<` minimum to `<=` | R4 | "allows SAVE20 when the subtotal before discounts is exactly 800" | 2 failed, 67 passed. R4 and R5 allows SAVE20 when the subtotal before discounts is exactly 800: `Error: Coupon SAVE20 cannot be used: expected a subtotal of at least 800, received 800` | Killed | None needed |
| F05 | Wrong operator | `src/coupons.ts`, `applyCoupon`: `Math.min` to `Math.max` | R5 | FLAT50 rows for 200 and 49.99 | 4 failed, 65 passed. R4 and R5 takes 50 for FLAT50 when 200 is left: `expected 200 to be 50` | Killed | None needed |
| F06 | Wrong constant | `src/order.ts`, `standardShippingFee`: `50` to `45` | R7 | R7 rows that expect 50; the 563 breakdown | 5 failed, 64 passed. R7 shippingFee is 50 for 1 item(s) worth 499.99 with a threshold of 500: `expected 45 to be 50` | Killed | None needed |
| F07 | Removed validation | `src/pricing.ts`, `lineTotal`: quantity check removed | R1 | The four "rejects quantity" rows | 5 failed, 64 passed. R1 rejects quantity 0 because it is just below the minimum: `expected function to throw an error, but it didn't` | Killed | None needed |
| F08 | Removed validation | `src/pricing.ts`, `lineTotal`: unit price check removed | R1 | The three "rejects unit price" rows | 3 failed, 66 passed. R1 rejects unit price -0.01 because it is just below the minimum: `expected function to throw an error, but it didn't` | Killed | None needed |
| F09 | Wrong order | `src/order.ts`, `buildBreakdown`: coupon taken from the subtotal, before the tier discount | R5 | "takes the coupon from the amount left after the tier discount"; worked example | 5 failed, 64 passed. R5 takes the coupon from the amount left after the tier discount: `expected 110 to be 93.5` | Killed | None needed |
| F10 | Wrong order | `src/order.ts`, `buildBreakdown`: VAT calculated after shipping, on amount + shipping | R6 | "R6 VAT does not include shipping" | 5 failed, 64 passed. R6 VAT does not include shipping: `expected 21 to be 14` | Killed | None needed |
| F11 | Removed rounding | `src/pricing.ts`, `lineTotal`: `round2` removed | R1 | "rounds half a piastre up to 2 decimals" | 1 failed, 68 passed. R1 rounds half a piastre up to 2 decimals: `expected 1.005 to be 1.01` | Killed | None needed |
| F12 | Removed rounding | `src/pricing.ts`, `subtotal`: `round2` removed | R2 | None: no test cart has a sum that drifts | All 69 passed | **Survived** | Added "rounds the sum, so decimal prices do not drift" |
| F13 | Removed rounding | `src/order.ts`, `buildBreakdown`: `round2` removed from VAT | R6 | "R6 VAT is rounded to 2 decimals" | 6 failed, 63 passed. R6 VAT is rounded to 2 decimals: `expected 13.998600000000001 to be 14` | Killed | None needed |
| F14 | Removed rounding | `src/order.ts`, `buildBreakdown`: `round2` removed from total | R8 | Unsure: only if a tested total happens to drift | All 69 passed | **Survived** | Added "rounds the total to 2 decimals" |
| F15 | Missing await | `src/order.ts`, `priceOrder`: `await` removed before `fetchCoupon` | R10 | `priceOrder` worked example and both rejections | 3 failed, 66 passed. R10 priceOrder resolves with the breakdown of the worked example: `expected { subtotal: 1100, …(6) } to deeply equal { subtotal: 1100, …(6) }` | Killed | None needed |
| F16 | Changed config default | `src/config.ts`, `defaultVatRate`: `0.14` to `0.15` | R9 | The two "uses the defaults" tests | 10 failed, 59 passed. R9 uses the defaults when both variables are missing: `expected { vatRate: 0.15, …(1) } to deeply equal { vatRate: 0.14, …(1) }` | Killed | None needed |
| F17 | Config read once | `src/config.ts`, `VAT_RATE` read once at import time | R9 | "uses valid overrides"; "sees a variable that changes between two calls" | 9 failed, 60 passed. R9 sees a variable that changes between two calls: `expected 0.14 to be 0.2` | Killed | None needed |
| F18 | Removed normalising | `src/coupons.ts`, `findCoupon`: `.toUpperCase()` removed | R4 | "finds SAVE20 when the typed code is in mixed case" | 2 failed, 67 passed. R4 finds SAVE20 when the typed code is in mixed case: `Error: Unknown coupon code: expected one of SAVE10, SAVE20, FLAT50, received "sAvE20"` | Killed | None needed |
| F19 | Side effect | `src/pricing.ts`, `subtotal`: items sorted in place by price | R11 | "leaves the items array and its items unchanged" | 1 failed, 68 passed. R11 leaves the items array and its items unchanged: `expected [ { sku: 'MOUSE', …(2) }, …(2) ] to deeply equal [ { sku: 'MOUSE', …(2) }, …(2) ]` | Killed | None needed |
| F20 | Missing await | `src/order.ts`, `fetchCoupon`: the awaited 50 ms wait removed | R10 | None: the tests let every timer finish and never look at the wait | All 69 passed | **Survived** | Added "is still waiting for the catalog service after 40 ms" |
| F21 | Side effect | `src/coupons.ts`, `applyCoupon`: used FLAT50 amount written back to the coupon | R11 | None: no test compares a coupon before and after | 1 failed, 68 passed. R8 ships free when the discounts leave exactly 500: `expected { subtotal: 611.11, …(6) } to deeply equal { subtotal: 611.11, …(6) }` | Killed | Killed by luck, see below. Added "leaves the coupon unchanged when FLAT50 is only partly used" |
| F22 | Boundary | `src/pricing.ts`, `lineTotal`: `quantity < 1` to `quantity <= 0` | Nothing (R1 rule) | None: the same rule for whole numbers | All 69 passed | Survived (equivalent) | Equivalent mutant, justified below |

## Survivors and what was done

Four faults survived, and one was killed for the wrong reason.

| Id | Why the tests missed it | New test | Result with the fault seeded again |
|---|---|---|---|
| F12 | Every cart had prices whose sum is exact in floating point | `pricing.test.ts`, R2 rounds the sum, so decimal prices do not drift | 1 failed, 72 passed: `expected 0.30000000000000004 to be 0.3` |
| F14 | No tested total drifted before rounding | `order.test.ts`, R8 rounds the total to 2 decimals | 1 failed, 72 passed: `expected 72.78999999999999 to be 72.79` |
| F20 | The async tests let all timers finish, so a missing wait looked the same | `asyncPricing.test.ts`, R10 is still waiting for the catalog service after 40 ms | 1 failed, 72 passed: `expected true to be false` |
| F21 | Not a survivor, but the only failure was a later R8 test that received the damaged coupon. Run alone, that test would have passed | `coupons.test.ts`, R11 leaves the coupon unchanged when FLAT50 is only partly used | 2 failed, 71 passed: `expected { kind: 'fixed', code: 'FLAT50', …(2) } to deeply equal { kind: 'fixed', code: 'FLAT50', …(2) }` |

**F22 is an equivalent mutant.** `lineTotal` rejects a quantity when `!Number.isInteger(quantity) || quantity < 1`. The second check is only reached by whole numbers, and there is no whole number between 0 and 1, so `< 1` and `<= 0` reject exactly the same values. No input can tell them apart, so no test can kill it.

## Can every test fail?

After F01 to F22, 23 of the 73 tests had not been seen failing yet. A second round was seeded in the same way to check them. It is not part of the score. With both rounds, **each of the 73 tests has failed at least once**.

| Id | File and change | Breaks | Actual result |
|---|---|---|---|
| C01 | `src/coupons.ts`, message start changed to "Invalid coupon code" | R4 | 5 failed, 68 passed |
| C02 | `src/config.ts`, negative check removed | R9 | 2 failed, 71 passed |
| C03 | `src/config.ts`, not-a-number check removed | R9 | 3 failed, 70 passed |
| C04 | `src/coupons.ts`, `.trim()` removed | R4 | 1 failed, 72 passed |
| C05 | `src/coupons.ts`, catalog typo: `SAVE1O` with a letter O | R4 | 10 failed, 63 passed |
| C06 | `src/coupons.ts`, minimum check removed | R4 | 3 failed, 70 passed |
| C07 | `src/coupons.ts`, FLAT50 `amountOff`: `50` to `40` | R4 | 4 failed, 69 passed |
| C08 | `src/order.ts`, empty-cart rule removed from `shippingFee` | R7 | 2 failed, 71 passed |
| C09 | `src/pricing.ts`, `unitPrice * quantity` to `+` | R1 | 20 failed, 53 passed |
| C10 | `src/pricing.ts`, sum starts at `1` | R2 | 18 failed, 55 passed |
| C11 | `src/pricing.ts`, `>= 500` to `>= 499` | R3 | 1 failed, 72 passed |
| C12 | `src/pricing.ts`, `>= 1000` to `>= 999` | R3 | 1 failed, 72 passed |
| C13 | `src/pricing.ts`, lowest tier returns `5` | R3 | 7 failed, 66 passed |

## Review round

The self-review of pull request 4 found that no test passed a coupon code with an empty cart. Two tests were added (75 in total) and checked with two more faults, which are not part of the score.

| Id | File and change | Breaks | Actual result |
|---|---|---|---|
| V01 | `src/order.ts`, `calculateOrder`: empty-cart check removed, so the code is looked up | R8 | 1 failed, 74 passed. R8 returns 0 for every field of an empty cart even with a coupon code |
| V02 | `src/order.ts`, `priceOrder`: empty-cart check removed, so the code is looked up | R10 | 1 failed, 74 passed. R10 priceOrder resolves with a total of 0 for an empty cart even with a coupon code |

The tests use SAVE20 on purpose. V01 was also tried with SAVE10 in the test, and all 75 tests passed: 10% of nothing is 0 with or without the fault, so a SAVE10 test could not have caught it.

## Second review

After pull request 4 was merged, 21 other faults were seeded to look for gaps that the first list had missed. No test was predicted for them in advance, so they are not part of the mutation score. Five survived. Four of them were real gaps, and each is now caught by a new test (79 tests in total).

| Id | File and change | Breaks | Before (75 tests) | After (79 tests) | New test |
|---|---|---|---|---|---|
| N03 | `src/order.ts`, `buildBreakdown`: `round2` removed from the discounted amount | R8 | All 75 passed | 1 failed, 78 passed | R8 rounds the discounted amount to 2 decimals |
| N06 | `src/order.ts`, `calculateOrder`: an empty code treated as "no coupon" | R4 | All 75 passed | 1 failed, 78 passed | R8 rejects an empty coupon code instead of ignoring it |
| N07 | `src/order.ts`, `priceOrder`: an empty code treated as "no coupon" | R4, R10 | All 75 passed | 1 failed, 78 passed | R10 priceOrder rejects an empty coupon code instead of ignoring it |
| N21 | `src/order.ts`, `couponLookupDelayMs`: `50` to `5000` | R10 | All 75 passed | 1 failed, 78 passed | R10 has answered after 100 ms |
| N02 | `src/order.ts`, `buildBreakdown`: `round2` removed from the amount after the tier | Nothing found | All 75 passed | All 79 passed | None, see below |

**N02 is treated as an equivalent mutant.** The amount after the tier is only used to calculate the coupon and the discounted amount, and both are rounded again. The engine was compared with and without the fault for every subtotal from 0.01 to 3000.00 with each coupon, and no result differed.

The other 16 faults were caught by the 75 tests that already existed:

| Ids | Faults |
|---|---|
| N01, N13, N15, N16 | Rounding removed from the tier discount or the percent coupon, rounding down, no protection against floating-point noise |
| N04, N05 | Free shipping checked on the subtotal, or on the amount with VAT |
| N08, N09, N10, N20 | VAT_RATE of 1 rejected, wrong default threshold, empty variable not defaulted, spaces accepted |
| N11, N12, N14 | SAVE20 at 25%, a minimum of 801, minimum checked after the tier discount |
| N17, N18, N19 | Fractions accepted as quantity, infinite or NaN price accepted, price 0 rejected |

## Mutation score

The score covers the 22 planned faults, F01 to F22. All of them were seeded again after the new tests were added.

| | Tests | Faults | Equivalent | Killed | Survived | Score |
|---|---|---|---|---|---|---|
| Before strengthening | 69 | 22 | 1 | 18 | 3 | 18 / 21 = 85.7% |
| After strengthening | 73 | 22 | 1 | 21 | 0 | 21 / 21 = 100% |

A score of 100% means that the suite catches these 21 faults. It does not prove that the engine has no bugs.
