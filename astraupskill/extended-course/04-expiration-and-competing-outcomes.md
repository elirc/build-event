# Expiration and competing outcomes

## Expiry is processed, not instantaneous

Read [expire-pending-orders.ts](../../apps/api/src/jobs/expire-pending-orders.ts) and `releaseReservation` in [reservation.service.ts](../../apps/api/src/services/reservation.service.ts). The expiry job schedules repeated checks every sixty seconds. Each check reads at most one hundred pending orders whose expiry is before the current time, then releases them sequentially. The timestamp establishes eligibility for selection; a worker run performs the actual release. These are different moments.

Suppose an order expires at twelve o'clock and the next successful check starts twenty seconds later. Reserved inventory may remain reserved during that interval. If the queue is unavailable or the worker is delayed, the interval can grow. The source does not establish a guarantee that every hold is released within exactly sixty seconds. A repeat interval is a scheduling configuration, not an end-to-end latency bound that includes queue delay, database latency, failures, and work already ahead of an order.

The query has a batch limit but no explicit ordering in the shown call. Do not assume oldest-first processing from the fact that the records are expired. If fairness or predictable oldest-first lag becomes a requirement, define an ordering and a stable tie-breaker, then verify it. Similarly, a batch of one hundred limits the work discovered by one query, not the total number of expired orders that can exist.

## Release has a different claim shape

Inside its transaction, `releaseReservation` loads the order and its items. Missing or non-pending orders return without changes. For a pending order, each item's reserved quantity is decremented and the tier version increments. Finally the order is updated to expired and its expiry cleared. Unlike `completeOrder`, this function does not first conditionally claim pending status with an affected-row result. It relies on its read and transaction behavior while performing unconditional updates by identifier.

This distinction deserves an adversarial schedule. Imagine completion and release both read the same pending order. Completion attempts its conditional claim and then moves inventory from reserved to sold. Release has already decided from its read to decrement reserved inventory and expire the order. Which changes ultimately commit depends on transaction scheduling, locking, isolation, and the exact operations the database accepts or aborts. A paper trace should expose the competing decisions without asserting a particular PostgreSQL outcome that has not been measured.

What can be said directly from source is narrower and still valuable: completion has an explicit pending-state mutation predicate, while release's final order mutation does not. A proposed repair can make both operations compete for one terminal transition. That proposal must be designed, not assumed to arise automatically from the word transaction. A transaction groups writes; its isolation and conflict behavior determine what stale observations mean.

## A conservation ledger

Use a tier with capacity twenty, sold six, and reserved four. One pending order owns two of those reserved units. Completion should produce sold eight and reserved two, leaving available capacity unchanged at ten. Release should leave sold six and reduce reserved to two, increasing availability to twelve. These are alternative consequences for the same reserved entitlement, not two actions that should both apply independently.

Write the order identifier beside the two-unit allocation. Without that identity, aggregate counts can hide a double release. A total reserved count of two might look plausible even if the wrong order was released and another hold remains unrepresented. A robust audit relates the aggregate counters to the orders and items that justify them. The exercise does not require adding a new inventory ledger to the application, but it teaches why a proposed reconciliation query needs more than a single nonnegative assertion.

Now introduce a duplicate release. A purely sequential second call reads expired state and returns without changes. That is useful retry behavior. It does not establish the same result for two overlapping calls that both read pending state before either writes. Separate the sequential retry test from the concurrent release test. Their schedules differ at the decisive read, so they provide different evidence even if both are described informally as duplicates.

A common weak test only verifies that release returns successfully twice. Since the method does not return a detailed release result, success alone reveals little about inventory. Assert the final order status and reserved count, and compare the changes attributable to the order's quantity. For an integration test, read from a fresh query after both transactions settle rather than trusting a cached object mutated by the fake.

## Time semantics at the boundary

The expiry worker selects timestamps strictly less than its captured current time. Checkout rejects an expiry strictly before its own current time. Reservation checks whether the tier's sale has not started or has ended using its captured time. Equality therefore deserves deliberate boundary cases. The operational clock may rarely land on the exact same millisecond, but tests should make the intended comparison visible instead of relying on timing luck.

Clock skew can complicate a multi-process deployment. This source uses application-created dates for these decisions. A proposal to use a database clock could centralize time authority for a conditional transition, but it would change the query design and testing strategy. Do not describe such centralization as already implemented. First record which process supplies each decision time and which persisted timestamp is being compared.

There is also a difference between expiring a hold and reversing a completed sale. The release method refuses a non-pending order on its initial read. It is not a refund workflow. If a payment confirmation arrives after release has made the order expired, deciding whether to refund, reallocate inventory, or escalate requires a business policy beyond this function. Avoid silently treating payment success as permission to oversell or treating local expiration as proof that no money moved remotely.

## Backlog as an observable incident

Construct a hypothetical queue incident with three hundred eligible orders and one hundred processed per check. Even if every release were instantaneous and every check ran on time, several batches would be needed. Real execution adds per-order transaction time. Since the loop awaits each release, one slow order delays subsequent orders in that batch. A thrown release error can interrupt the iteration unless handled by surrounding queue behavior; the function shown does not catch each order's failure individually.

A useful operational metric is the age of the oldest eligible pending order, accompanied by the count of eligible orders and release outcomes. Queue job count alone may not reflect the business backlog, because one job processes many orders. Reserved capacity that remains attached to expired holds is another useful signal, but it should be computed with clear assumptions about order-item consistency.

Propose a bounded recovery procedure: inspect the backlog, run a controlled batch against an isolated environment first, verify counts and terminal states, then define an approved operational action. Do not turn this lesson into an instruction to run bulk release against a live database. The educational goal is to connect scheduling, state transition, and inventory conservation before choosing a remediation command.

## Independent exercises

**BE-04.1: Two meanings of duplicate.** Draw a sequential duplicate release and an overlapping duplicate release. Identify the read that changes the argument. Specify final-state assertions needed in a database test, and explain why two successful method returns are insufficient.

**BE-04.2: Completion versus expiry.** Start with an order owning two reserved units. Write the correct inventory vector for each terminal outcome and propose a shared conditional-claim protocol. Label the protocol as a change. Include the loser behavior when the other outcome has already won.

**BE-04.3: Expiry incident.** A dashboard says the worker runs every minute, but customers still see unavailable inventory after holds expire. Give three source-grounded explanations to investigate, and define one metric that measures business lag rather than queue activity. Do not invent measured latency or promise exact fairness from the unordered batch query.
