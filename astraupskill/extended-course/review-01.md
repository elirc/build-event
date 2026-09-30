# Review: reservation, binding, completion, and admission

Use this guide after writing your own predictions. The answers describe the source read for this installment. They are not reports of newly executed database or provider experiments.

## BE-01.1: Retry classification

An optimistic-lock error on the first attempt permits a randomized delay and another attempt. If the second attempt succeeds, there are two transaction attempts. Repeated optimistic-lock errors consume at most five attempts; the fifth is rethrown because the retry condition requires an earlier attempt. An unrelated database error on the first attempt is rethrown immediately. None of these normal paths demonstrates entry into the fallback 503 after the loop. The successful path returns, and the exhausted failing path throws.

A broad retry catches permanent faults as well as recognized contention. It can increase load during an outage and obscure the first useful error. A sound repair would classify known transient database conflicts, preserve an attempt budget, and define the outward failure after exhaustion. Award full credit only when the answer separates the custom error's identity from database-driver error codes and follows the final iteration rather than relying on the fallback message's wording.

## BE-01.2: Aggregate demand

The service checks each quantity against the maximum separately. Two quantities of three each pass a maximum-of-four comparison independently if other checks permit them. The next source to inspect is request validation and any normalization performed before this method. Without that evidence, the correct finding is a service-level gap in aggregate validation, not a proven endpoint exploit. A proposed normalization can combine quantities by tier, then apply integral, positive, maximum, and inventory rules to the aggregate before mutation.

For rollback, arrange a request for tier A and tier B where A is available and B is insufficient. Assert the rejection and then inspect A's committed reserved count and version. Both should equal their initial values under transactional rollback. A fake that changes A and never restores it is unsuitable for proving this invariant. It may still expose an interaction sequence, provided its limited purpose is stated.

## BE-01.3: Evidence design

The interaction test can verify that an insufficient second item prevents order creation and that the error propagates. The database test can verify absence of committed partial inventory changes after the same failure. A good review statement is: "The tests cover rejection sequencing and rollback for this multi-tier failure. They do not establish every concurrent schedule, retry classification, or database deployment configuration, so they are not a universal proof against overselling."

Reject answers that call a callback fake an integration test solely because its method name contains transaction. Also reject assertions about overselling based only on response counts. Accepted responses and committed quantities can diverge after partial failures, so both belong in stronger experiments.

## BE-02.1: Binding matrix

After the zero-row binding result, a missing order produces not found. A different owner produces forbidden. A completed order produces a conflict because it is no longer pending. A same-owner, same-amount pending order without a binding produces the checkout-changed conflict. A compatible pending order with a different persisted binding causes retrieval of that persisted intent and returns its client secret. In every listed case, provider creation has already occurred on this path before reconciliation starts.

The final sentence matters. A learner who treats the conflict as proof that nothing remote happened has lost the central distributed boundary. The source can refuse a local attachment without erasing the remote result. A future reconciliation mechanism needs identifiers and state evidence sufficient to distinguish an unused intent from one whose status has progressed.

## BE-02.2: Deadline crossing

Let expiry be noon, initial validation be one second before noon, and provider completion be two seconds after noon. If the order remains pending with unchanged binding fields, the current update condition can still match because it contains no time comparison. In a second schedule, an expiration process changes the order to expired at noon before the update. The status predicate then prevents binding, and reconciliation sees non-pending state.

A proposed condition can require expiry to be absent or later than the decision time, together with the existing ownership and snapshot constraints. The design must define the authority for that time and the handling of a remote intent created before rejection. Merely adding a condition does not solve remote cleanup. Full credit requires that limitation as well as the predicate proposal.

## BE-02.3: Test authority

A justified mocked-test statement is: "Repeated checkout attempts construct the same order-scoped idempotency key and reconcile a lost local binding to the persisted winner." Stronger claims need the provider's actual idempotency contract and appropriately isolated contract evidence, including parameter consistency and relevant retention assumptions. A timeout after remote creation but before local binding can leave a locally unbound intent. The conditional update protects local state, not the existence of remote work.

## BE-03.1: Repair without reissuing

Preserve the completed order and existing ticket identities. Inventory should not be moved from reserved to sold again. Determine which tickets lack usable artifacts, then regenerate or recover only those artifacts under a stable per-ticket identity. Record attempts and final readiness so that a repeated repair can converge safely. The current completion path exits early for an already completed order, so repeating it is not sufficient evidence of artifact repair.

The proposal also needs to distinguish missing from temporarily unavailable storage. A transient read failure should not automatically trigger entitlement recreation. A strong answer includes an operator-visible way to inspect artifact status and a bounded retry policy. It does not require adopting a particular queue technology before identifying the invariant.

## BE-03.2: Loser responses

If the reread is checked in, return the stored check-in time and stored staff name, or the source's unknown-staff fallback. If the ticket exists with another status, return the status-based failure. If it has disappeared, return not found. The loser does not write its own time after the failed condition. Preserving the winner's record is essential for audit interpretation and for explaining the refusal at another door.

An answer that always returns already checked in after zero affected rows is incomplete. The failed condition establishes only that the row no longer matched the predicate at mutation time. Reconciliation supplies the reason. Do not collapse a missing record or a non-valid state into a successful previous admission without evidence.

## BE-03.3: Proof boundaries

The described test can verify branch selection after a mocked payload, that the completion code requests its mutations in the expected sequence, and that a later scan receives the already-checked-in response under the fake's state. It cannot prove real signature validation, database rollback, or simultaneous conditional-claim behavior. Add real-token verifier tests, isolated database failure tests, and controlled concurrent database claim tests respectively.

None of those experiments proves that every staff member follows the admission policy. An operational rehearsal must examine what the scanner displays, how stale results are handled, and what staff do during connectivity loss. Keep that evidence separate from the correctness of a conditional SQL update. Full marks go to a review that improves confidence without inventing certainty.

## Portfolio checkpoint

Submit the reservation trace, the payment binding matrix, and the completion/artifact lane diagram as one short evidence packet. Each artifact should name its source, assumptions, observable outcome, and unproven boundary. Reviewers should be able to tell which conclusions follow directly from control flow and which require a future experiment. If those categories remain mixed, revise the packet before proceeding to deeper failure labs.
