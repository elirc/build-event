# Prices and representation at the payment boundary

## Follow one price through the system

Read [reservation.service.ts](../../apps/api/src/services/reservation.service.ts) and [order.service.ts](../../apps/api/src/services/order.service.ts). Reservation converts each tier price to a JavaScript number, multiplies by quantity, accumulates a subtotal, and adds a fee of 2.9 percent plus thirty cents when the subtotal is positive. Checkout converts the stored total to a number and rounds total times one hundred for the payment provider. Those are the visible arithmetic steps. This chapter asks whether they implement the intended pricing policy, rather than assuming every numeric expression means the same kind of money.

Prerequisites are decimal places, rounding, and the difference between a business amount and its representation. You do not need to memorize floating-point bit layouts. You do need to know that JavaScript numbers cannot represent every decimal fraction exactly, and that choosing when to round is a business decision. Rounding each line and rounding only the final sum can produce different totals. Neither rule is automatically correct without a pricing policy.

Use a concrete order with two units at ten dollars. The service calculates a twenty-dollar subtotal. The percentage fee is fifty-eight cents, and the fixed fee adds thirty cents, giving a nominal total of twenty dollars and eighty-eight cents. Checkout is expected to request 2,088 minor units after its rounding step. This example is easy because it hides some representation difficulties. It is useful as a readable baseline, not as a sufficient test of the arithmetic boundary.

Now choose a subtotal whose percentage fee has more than two decimal places. The formula can produce a total with fractional cents before persistence and checkout conversion. Write down whether the product intends to round the fee separately, round each item, or round only the final charge. If the receipt displays one rounding policy while the provider receives another, a customer can observe a mismatch even when each local calculation appears reasonable.

## Three amounts deserve separate names

The tier unit price, the stored order total, and the provider's integer amount are related but not identical values. Give them distinct names in a trace. If you call all three amount, it becomes easy to accidentally compare dollars with cents or to round an already-integer amount again. A test should state the unit of every literal that crosses a boundary.

The checkout validation checks that the converted total is finite and positive, and that the rounded minor-unit amount is a safe integer of at least one. This blocks several malformed or unusable values before provider creation. It does not define a complete currency system. The provider request shown uses USD, and the conversion assumes a two-decimal minor-unit scale. A multi-currency extension would need explicit currency metadata, scale rules, supported-currency policy, and tests for currencies whose minor units differ.

The free-order branch occurs before the paid amount validation and is selected when numeric conversion equals zero. This is a separate business path that issues entitlements without creating a payment intent. Negative values are not free orders; they fail the paid validation. A small positive amount that rounds below one minor unit also fails. Include all three cases in a boundary table rather than grouping them as nearly zero.

## Worked investigation: the receipt differs by a cent

Imagine support receives a report that an order summary shows one amount while checkout charges a cent more. Do not begin by changing the rounding function. First capture the authoritative tier price, quantity, subtotal, fee, stored total, and provider request amount using invented or appropriately redacted identifiers in the teaching fixture. Then reproduce the arithmetic from those values. Determine which layer produced the first disagreement.

If the display rounded the fee while the stored total retained extra precision, the discrepancy may be a policy mismatch. If the provider request multiplied a value already expressed in cents, it is a unit bug. If an order was edited between reading and binding, it is a state-consistency problem. The conditional binding in checkout addresses stale order snapshots, but it does not by itself prove that display formatting and pricing arithmetic share the same policy.

A well-scoped repair proposal names the authoritative calculation and derives all downstream representations from it. One approach is integer minor-unit arithmetic for supported currencies, with an explicit rounding rule for percentage fees. Another is decimal arithmetic with a documented conversion boundary. This chapter does not select or install a money library. The requirement is that the chosen representation make the policy reviewable and prevent accidental implicit conversions.

## Property-oriented tests

Examples catch known disagreements; properties examine relationships over many examples. Useful properties include a zero subtotal following the free-order rule, a positive charge producing a positive safe integer when accepted, and a receipt amount agreeing with the provider amount under the declared rounding policy. If a proposed fee algorithm is monotonic, increasing quantity should not decrease the total for a fixed nonnegative price. State the assumptions before treating that as universal: promotions or tiered discounts can change it.

Be careful with decomposition properties. Doubling an order is not necessarily equivalent to two separate orders because the fixed fee is charged per order. An assertion that total for twice the quantity equals twice the original total would fail legitimately under this fee structure. This is an excellent test-design lesson: an attractive algebraic property can conflict with the domain's actual fee policy.

The same caution applies to rounding. A property expecting exact equality between floating-point intermediate sums may be inappropriate, while a property comparing final integer minor units under the intended conversion can be meaningful. Do not hide every disagreement behind a generous tolerance. Money tests should identify which rounding difference is allowed and where it is introduced.

## Independent exercises

**BE-07.1: Units table.** Trace a two-ticket order from unit price through fee to provider amount. Label every value with its unit and identify the exact conversion to minor units. Then choose a subtotal that produces fractional-cent fees and write the policy question that must be resolved.

**BE-07.2: False property.** Explain why two one-ticket orders need not cost the same as one two-ticket order under the current fixed fee. Propose a property that still usefully checks quantity behavior without assuming fee additivity.

**BE-07.3: Boundary evidence.** Build a test matrix for zero, negative, non-finite, tiny positive, ordinary positive, and unsafe-large totals. Separate source-visible validation outcomes from any claims about the database's decimal storage or provider acceptance that require additional evidence.
