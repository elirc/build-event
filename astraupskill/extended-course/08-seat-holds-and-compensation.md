# Seat holds and compensation ownership

## The seat service uses a different resource model

Read [seating.service.ts](../../apps/api/src/services/seating.service.ts) and the seat-hold route in [order.routes.ts](../../apps/api/src/routes/order.routes.ts). General admission capacity is an aggregate counter. Assigned seating uses individually identified seats. The seat service computes one hold deadline, attempts to change requested available seats to held for the user, and compares the affected count with the length of the input list. On a partial result, it performs a compensating update and then queries unavailable seats.

This operation is not wrapped in a transaction in the shown method. It therefore deserves a different trace from the reservation transaction. Do not transfer rollback guarantees from one service to another because both use Prisma. Here the cleanup is explicit application behavior that runs after a partial claim. Its predicate determines exactly which holds it may undo.

The initial predicate scopes seats to the requested event through row, section, and seating chart. That relationship check is important because the request contains both event and seat identifiers. A caller cannot be assumed to supply a consistent combination merely because both are nonempty strings. The initial mutation's event scope is visible in source and should appear in tests.

## Count equality assumes an input interpretation

Suppose the input contains two distinct available seats. If both change, the affected count equals two and the method reports success. If only one changes, the method enters cleanup. Now suppose the input repeats the same seat identifier twice. The array length is two, but an update matching that identifier still affects one seat row. The count comparison then reports a partial outcome even though the one distinct requested seat was available.

The route schema bounds the seat identifier array but does not visibly require uniqueness. A proposed request normalization can reject duplicates or deduplicate before comparing counts. Those are different client contracts. If a customer asks twice for the same seat, rejecting the malformed selection might produce clearer feedback than silently treating it as one selection. The important point is to make the interpretation explicit instead of letting row count accidentally define it.

Affected-row count also does not identify which rows changed. If compensation must undo only work from this invocation, it needs a way to recognize those claims. The current cleanup predicate uses the requested identifiers and `heldBy` equal to the user. It does not use a unique hold-attempt token. That distinction becomes important when one user has multiple requests in flight or already owns an earlier hold.

## Worked schedule: cleanup touches an older hold

User U already holds seat A from an earlier request. U then requests A and B, where B is available. The initial update can claim B but cannot change A because A is not available. Its affected count is one rather than the input length two, so cleanup runs. The cleanup predicate can match both A and B because both are now held by U and both identifiers appear in the input. It can therefore release the pre-existing hold as well as the newly acquired one.

This schedule follows the predicates directly and illustrates a compensation-ownership problem. It is not a claim that an outside user can release another user's hold through this path; the predicate includes the current user. The relevant ambiguity is between two operations by the same user. User identity is not always sufficient as an operation identity.

A proposed repair might attach a distinct attempt identifier to each acquired hold, then compensate only that attempt. Another approach is a transaction that atomically acquires the whole set or rolls back. Each requires careful consideration of existing holds, duplicates, expiry, and the product's desired reselection behavior. Reusing the current timestamp as an attempt token can be fragile if its uniqueness is not guaranteed. Choose an identity with a clear contract.

## Failure reports can be surprising

After cleanup, the service queries requested seats whose status is not available and returns those identifiers as failed seats. In the older-hold example, cleanup may leave both seats available, so the operation can report failure with an empty failed-seat list. This is not logically impossible: the failure was the inability to acquire the requested set under the count rule, while the later query describes current availability after compensation. The two observations occur at different times and answer different questions.

The interface should not treat an empty failure list as proof that the overall operation succeeded. It should respect the explicit success flag. A better future response contract might include a failure category such as duplicate input, partial acquisition, or stale selection, while keeping current availability as a separate observation. That is a proposed API improvement, not current behavior.

The cleanup also changes state in another operation after the first claim. A process failure between claim and cleanup can leave a partial hold until another recovery mechanism handles it. A cleanup failure can similarly interrupt the intended compensation. This is why naming an update compensation does not make it equivalent to atomic rollback. It is another fallible operation with its own authority and retry requirements.

## Design a bounded experiment

A service interaction fake can record initial and cleanup predicates and simulate affected counts. It can demonstrate that the cleanup is scoped by user rather than attempt. A stateful model can reproduce the older-hold schedule and the empty failed-seat list. A database integration test is needed to establish actual relation filtering, row counts, and concurrent behavior for the deployed Prisma and database configuration.

Use a small fixture: one event, one section, one row, and three seats. Give the user one older hold, leave another available, and reserve the third for someone else. Run separate cases for all available, duplicate identifiers, mixed ownership, and partial failure. Assert final state for every seat, not just the returned boolean. If a proposed repair uses attempt identifiers, assert that the older hold survives its cleanup.

## Independent exercises

**BE-08.1: Duplicate selection.** Trace a request containing one seat identifier twice. Explain how input length differs from affected row count and propose either rejection or normalization with a clear client-visible contract.

**BE-08.2: Compensation ownership.** Reproduce the older-hold schedule and name the exact cleanup predicate that permits it. Propose a repair that distinguishes operation identity from user identity, and explain how a failed cleanup remains recoverable.

**BE-08.3: Response interpretation.** Explain how a failed operation can return an empty failed-seat list. Design a UI response that does not invent success, and propose a more informative response shape while keeping actual current behavior distinct.
