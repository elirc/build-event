# Review: expiry, callbacks, and scoped access

## BE-04.1: Duplicate release schedules

In the sequential schedule, the first call changes pending to expired before the second reads. The second therefore exits without decrementing inventory. In the overlapping schedule, both can observe pending before either final update. The read-before-write guard alone no longer proves a single decrement. A real database experiment must determine whether locking, isolation, or an abort prevents conflicting commits under the chosen schedule.

Assert final order status, reserved count, and the quantity attributable to the released order. Include tier version where it helps identify how many mutations occurred. Successful method returns do not expose over-decremented counters. A full-credit answer avoids claiming a guaranteed corruption outcome from a paper trace while still identifying the missing explicit claim predicate.

## BE-04.2: Competing terminal outcomes

From capacity twenty, sold six, reserved four, completion of the two-unit order should yield sold eight and reserved two. Release should yield sold six and reserved two. A proposed protocol conditionally changes pending state to the chosen terminal state before applying that winner's inventory consequences within the same transaction. A losing operation should observe the established terminal state and avoid applying the alternative counters.

The proposal must handle transaction failure after the claim: if inventory changes fail, the claim must not survive independently. It should also distinguish already-completed from already-expired outcomes rather than returning a misleading generic success. This protocol is a design exercise; the existing release method does not already implement the same conditional pattern as completion.

## BE-04.3: Business lag

Investigate scheduling or queue delay, a backlog larger than the one-hundred-order batch, and slow or failing sequential releases. The query's lack of explicit ordering also means oldest-first fairness is not established by the source. Measure the age of the oldest eligible pending order alongside eligible count and release outcomes. That describes the age of business work still awaiting completion rather than merely proving that queue jobs are being enqueued.

An answer promising a maximum sixty-second release time from the repeat interval should be revised. The interval excludes several sources of delay. A useful operational report states observed lag, the observation window, and whether errors or capacity explain it, without inventing measurements.

## BE-05.1: Callback acknowledgement matrix

For a pending order whose completion and artifacts succeed, the entitlement becomes completed and the handler normally returns received. For a success event referencing an expired order, completion is skipped and the handler still normally returns received; no new artifact readiness follows from that acknowledgement. If completion commits and artifact generation then throws, the entitlement can remain completed while artifacts are incomplete and normal acknowledgement is interrupted by the exception.

These rows demonstrate why acknowledgement, fulfillment, and artifact readiness need separate columns. Do not infer a specific HTTP error status for an uncaught exception without also reviewing the registered error handler. The relevant conclusion here is that the normal return is not reached on that throwing path.

## BE-05.2: Correspondence after authenticity

A valid signature establishes the event through the configured provider verification boundary. It does not, by itself, prove that every local relationship inferred from metadata matches the application's intended binding. A proposed checker can compare the event's intent identity, expected amount, and currency with local state. It also needs a pending reconciliation category for legitimate events arriving before binding or while another local operation is still committing.

Blindly rejecting temporary mismatches can abandon real payments. Blindly accepting every authenticated payload can attach effects to inappropriate local state. A complete proposal records the discrepancy and defines how it will be retried or escalated. It does not claim the current handler already contains those checks.

## BE-05.3: Premature event markers

If an event is marked processed immediately after verification and the process then fails before local completion, a duplicate can be discarded even though no entitlement was issued. A better design might record receipt separately from completed processing, with durable pending work that remains discoverable. Alternatively, a processed marker can be committed with the exact local transition it certifies, while later artifact work has its own recoverable status.

The answer should define the marker's meaning, not merely add another boolean. Stable event identity helps deduplicate delivery, but different consequences can need their own stable identities and recovery evidence. Marking everything done early conceals rather than resolves failure windows.

## BE-06.1: Correcting a source claim

The normal reservation route parses a schema requiring integer quantities from one through ten before invoking the service. It therefore does not accept fractional quantities through that path merely because the service lacks its own integer assertion. The remaining concern is whether direct or future callers honor the same contract, and whether duplicate tier quantities are aggregated for per-order limits.

This answer models useful review behavior: update the finding when another layer supplies the missing constraint. Source-grounded teaching should not preserve a dramatic but incorrect claim after reading contrary evidence.

## BE-06.2: Organizer scope

A scan-only member of organizer A can pass the scan-access gate for A's event, but membership in A does not authorize organizer B's event. The membership lookup includes both the user identifier and the event's organizer identifier. An edit-only member does not satisfy scan permission unless its scan flag is also true. The organizer itself is allowed through the direct owner branch.

Tests should ensure the fake membership lookup respects that composite key. A fake returning the same membership for every query would erase the scope being tested. Include assertions on the lookup arguments as well as the resulting allow or deny behavior.

## BE-06.3: Rejection layers

A missing bearer credential is an authentication rejection. A fractional quantity is a request-schema rejection. A valid integer quantity for a tier belonging to another event is a service relationship rejection. A valid request exceeding current availability is a service inventory conflict. Each focused test should also assert that later inappropriate effects are absent: no reservation after authentication failure, no service call after parsing failure, and no committed inventory or order after transactional rejection.

A proposed duplicate-tier normalizer groups by tier identifier and sums validated integral quantities before applying aggregate business limits. It must remain bounded and preserve event relationship checks against current database state. The proposal should state whether duplicate entries are rejected or combined; silently choosing either policy changes the client's contract.
