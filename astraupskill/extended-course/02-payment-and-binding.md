# Payment creation and local binding

## Two systems participate in one user action

Read [order.service.ts](../../apps/api/src/services/order.service.ts), especially `checkout`. A customer presses one button, but the operation involves both local order state and a payment provider. The application cannot make an ordinary Prisma transaction atomically encompass a remote provider call. Instead, the source validates local state, creates or retrieves a payment intent, then conditionally binds an intent identifier to the local order. This chapter traces what that structure accomplishes and what remains outside its guarantee.

Bring three concepts from the reservation lesson: an observation can become stale, a conditional mutation can reject that stale observation, and retry policy must identify the action being repeated. Add a fourth concept here: two systems can disagree temporarily even when each behaves correctly. A provider may successfully create an intent while the application fails before saving its identifier. The absence of a local identifier is therefore not proof that no remote intent exists.

The source first loads the order, rejects missing orders and wrong owners, checks pending status, and checks expiration. These decisions precede provider interaction. Free orders follow a separate completion path. Paid orders convert the stored total to a number, multiply by one hundred, round, and require a finite positive total and a safe integer amount of at least one. Only after these checks does the service reuse or create a payment intent.

This order of work supports a useful negative claim: a paid order rejected by these amount checks should not reach the subsequent provider calls in this function. It does not establish that every valid business price is represented exactly throughout the application. Reservation currently computes fees with numeric arithmetic, while the provider expects integer minor units. The conversion is a boundary with explicit rounding behavior. A later money lesson can examine whether the pricing policy intends that behavior for every input.

## Separate remote identity from local ownership

When the order already contains a payment intent identifier, checkout retrieves that intent and returns its client secret. When no identifier exists, creation uses an idempotency key derived from the order identifier and a fixed payment-intent suffix. That key expresses the intended identity of this remote operation. Two attempts for the same order are intended to refer to the same provider operation, rather than to independently create unrelated payment attempts.

A local unit test that observes the same key on repeated create calls proves the application's request construction. It does not prove the payment provider's live deduplication behavior, retention period, or parameter-mismatch handling. Those are provider-contract questions. Keep the test's evidence narrow: stable local identity is visible; real remote behavior requires a separate contract test or authoritative provider documentation. Do not claim that a mocked create function demonstrates a distributed transaction.

The local binding condition contains more than `stripePaymentIntentId: null`. It also includes order identity, owner, pending status, captured total amount, and captured `updatedAt`. This condition says that the operation should attach its result only if the order still resembles the state it read. The timestamp can invalidate a stale attempt even when the amount has not changed. That is a conservative concurrency boundary, not merely a check for two simultaneous payment identifiers.

Write these as two different claims. The provider key attempts to stabilize the remote operation's identity. The database condition controls whether the resulting identifier may become the local order's binding. Neither substitutes for the other. A perfectly deduplicating provider cannot prevent the application from binding a result to the wrong local owner. A perfect local condition cannot erase a remote operation already created before that condition fails.

## Worked trace: two checkout requests

Requests A and B read the same pending order with no bound intent. Both validate ownership, time, and amount. Both call the provider with the same idempotency key. For this trace, assume the provider returns the same intent to both. A binds the identifier successfully. B's update finds that the identifier is no longer null and affects zero rows. The service does not immediately treat zero as a fatal error. It reloads the current order and reconciles the result.

If the order is still pending, still belongs to the same user, has the same numeric total, and contains that same identifier, B returns the client secret it already received. That is a deliberate accommodation of a concurrent winner. A naive implementation that treated every lost condition as a generic checkout failure would create an avoidable error even though the desired binding already exists.

Change the assumption: the provider returns a different identifier to B. Perhaps this is a deliberately adversarial fake used to test reconciliation rather than a realistic provider response under the same key. When the reload reveals A's persisted identifier, B retrieves that persisted intent and returns its client secret. The source makes the database's binding authoritative for the response. The test should assert retrieval of the persisted winner, not just that checkout returns some string.

Now let a different process change the order's amount while A is waiting for the provider. A's conditional binding fails. The reload observes the changed amount and produces a conflict. The remote intent may still exist. The source shown here does not cancel that newly created remote intent on this path. Recording this limitation is not a demand to add cancellation blindly: cancellation may itself be unsafe or unavailable in some remote states. It is a reason to define a reconciliation policy and make orphaned remote work observable.

## Same amount does not mean same snapshot

A subtle branch occurs when `updatedAt` changes but the amount and pending status do not. The binding condition can fail because the timestamp differs. The reconciliation branch does not require timestamp equality; it checks current ownership, status, amount, and presence of an identifier. If no identifier exists, it returns a checkout-changed conflict. If a valid binding does exist, it can converge to that winner. This is not identical to rerunning the original condition.

The distinction is sensible to discuss during review. Initial permission to bind depends on an unchanged snapshot. Recovering after a lost condition depends on whether a usable winner is now present. Those are different decisions with different evidence. When writing a test, assign a reason for the failed condition instead of merely programming `count: 0`. Otherwise the test may accidentally omit the very state change the branch is supposed to defend against.

Expiry illustrates another temporal edge. The method checks expiration before the provider call, but the binding condition does not include an expiry comparison. A slow provider call can cross the deadline while the order remains pending. A separate expiration worker may change status and thereby block the binding, but this function alone does not continuously enforce time. This is a proposed review topic, not proof of a particular production race frequency or a claim that all expired orders become bound.

## A safe adversarial fake

Before writing a runnable exercise, specify a fake in plain language. It needs an order snapshot returned by the first read, a provider create result, an affected-row count for the conditional update, and a current snapshot returned by reconciliation. It should log call order without storing real secrets. Use opaque labels for client secrets and identifiers. The useful assertions concern which label is returned and which operation is requested, not the content of any real credential.

Construct four cases: a direct winner, a loser that sees the same bound intent, a loser that sees a different bound intent, and a loser that sees a changed total. A faithful service test should import or extract the actual function with controlled dependencies. A simplified state-machine exercise should say explicitly that it models the branch contract. Both are educational; they answer different questions. Neither should use a live Stripe account for this lesson.

The deliberately broken starter can keep the same callable signature while replacing reconciliation with an unconditional return of the newly created intent's secret. That fault is small, relevant, and compatible with the surrounding current test setup. The repair is to make the persisted binding authoritative again. Restoring an old service snapshot would introduce unrelated differences and make failure attribution harder. A bounded exercise is most useful when one broken claim explains one failing assertion.

## Independent exercises

**BE-02.1: Binding matrix.** Build a table for a zero-row binding result with five current states: missing order, different owner, completed order, same pending order without a binding, and same pending order with a different binding. Predict the branch and any subsequent provider call. Keep provider creation, database binding, and retrieval as separate columns.

**BE-02.2: Deadline crossing.** Choose concrete times for order expiry, initial validation, provider response, and expiration-worker execution. Produce one schedule where binding succeeds after the deadline and one where status changes first and binding fails. State the exact assumption about order status required by each schedule. Propose a time-aware binding condition without claiming it is implemented.

**BE-02.3: Test authority.** Review the assertion, "Two checkout calls passed, therefore Stripe can never create duplicate payment intents." Replace it with a claim justified by a mocked test, and list the additional external evidence needed for the stronger provider claim. Include a case where a locally unbound remote intent can exist despite a safe conditional update.

Commit your table before reading the review. The goal is to recognize convergence, conflict, and unresolved remote work as different outcomes, rather than describing every repeated request as simply idempotent.
