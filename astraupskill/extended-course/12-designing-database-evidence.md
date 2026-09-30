# Designing database evidence without broad or misleading tests

## Different experiments answer different questions

Read the existing [order and check-in tests](../../apps/api/tests/order-checkin.test.ts) and the previous laboratory's [test runner](labs/checkin-claim/test.mjs). Both provide useful evidence with controlled dependencies. Neither is a substitute for a real database experiment. This chapter designs the next evidence layer without requiring you to start an unbounded load test or connect to a production database.

Begin with a claim, not a test framework. "A failing second item leaves no first-item reservation committed" is a transactional rollback claim. "Two simultaneous scans produce one successful claim" is a concurrent mutation claim. "A repeated checkout uses the same provider key" is an interaction claim. "The provider deduplicates a request after a network timeout" is a remote contract claim. These belong in different experiments and require different environments.

A useful test plan records setup, intervention, observation, and cleanup for each claim. Setup creates only the entities needed. Intervention forces the relevant failure or overlap. Observation reads the authoritative state after work settles. Cleanup removes only fixtures the experiment owns. A plan that says merely run tests under load is not sufficiently bounded or reviewable.

## Transaction rollback experiment

For a reservation rollback test, create two tiers under one event in an isolated database. The first has available capacity; the second does not. Submit a two-item reservation and expect rejection. Then reread the first tier, the second tier, and orders associated with the fixture user and event. The first tier's reserved count and version should remain at their initial values, and no partial order should exist.

The key observation is committed state after rejection. An in-memory object captured before the transaction may be stale or may have been mutated by a fake. Use a fresh database read. If the test uses an outer transaction for cleanup, be careful that the isolation arrangement does not hide the actual behavior you intend to measure. A nested test harness that changes transaction semantics can accidentally test a different operation.

Record the error category as well as state. A rollback can occur because the intended inventory check rejected the second item, or because an unrelated connection failure prevented useful work. The state may look equally unchanged, but only the first demonstrates the intended validation path. Tests should fail clearly when setup or infrastructure is broken rather than counting every exception as success.

## Concurrent claim experiment

For check-in, create one valid ticket and two authorized staff fixtures for the same event. The service-level experiment can focus on the database claim while a separate route test covers authorization. Arrange both requests to read eligibility before either completes its mutation, using a controlled synchronization point where feasible in an isolated test adaptation. Then let them proceed and record both results and the final ticket row.

Expected evidence includes one successful state claim, preserved winner metadata, and a loser response consistent with the final state. The exact loser mechanism can differ depending on how the real database schedules work. Do not require an implementation-specific error path unless it is part of the contract being tested. If a database abort occurs, classify it and determine whether the application maps it appropriately.

Running the same test repeatedly can improve confidence that a schedule occurs, but repetition is not a substitute for controlling the important overlap. A test that runs two promises concurrently may still execute the decisive reads and writes sequentially. Explain how the experiment establishes the intended interleaving. If it cannot, report the limitation rather than describing the result as exhaustive concurrency coverage.

## Reservation conflicts and retry classification

The reservation service asks for serializable isolation and retries only its custom optimistic-lock error. A database experiment should capture the actual error category produced under contention. Do not translate every failure into the custom error in the test harness, because that would erase the boundary you are investigating. The point is to discover whether the application's current classification matches the driver's actual outcomes.

Separate capacity exhaustion from transient contention. Once capacity is genuinely unavailable, retrying cannot create more inventory. A test with more requested tickets than capacity should expect legitimate conflicts. A test intended to study transient conflicts should ensure enough capacity exists so that contention, rather than permanent scarcity, explains failures. Workload design determines what the result means.

Order-number allocation is another source of failure that should not be merged with inventory contention. Record whether a failure arises while conditionally updating a tier, generating the count-derived reference, or creating the order. This helps a proposed repair target the correct boundary. Broadly increasing retry attempts may mask one symptom while increasing pressure on another.

## Fault injection after commit

The QR artifact gap is best tested with a failure injected after the completion transaction commits. Arrange an order with multiple tickets and make one artifact operation fail. Assert that the order and entitlement rows remain completed while readiness is incomplete. Then retry the existing completion entry point and observe whether it repairs the missing artifact. The expected source behavior is not a new guarantee of recovery; the experiment documents the gap that a proposed worker must address.

Do not simulate a post-commit failure by throwing inside the transaction callback. That would test rollback, which is a different boundary. Place the intervention where the production code performs the external or subsequent operation. A fault-injection test is only useful when its location matches the failure window described by the claim.

For a proposed repair worker, add a second experiment: fail after an artifact is generated but before readiness is recorded, then repeat. The repair should converge without issuing new tickets. It may generate an artifact more than once, depending on the design, but it must not duplicate the underlying entitlement. Distinguish acceptable repeated technical work from forbidden repeated business effects.

## Independent exercises

**BE-12.1: Claim-to-test mapping.** Classify five claims: stable provider key, native transaction rollback, concurrent single admission, real token verification, and physical staff compliance. Name the smallest appropriate evidence source for each.

**BE-12.2: Invalid fault location.** A proposed artifact-recovery test throws before the completion transaction commits and concludes that missing artifacts are harmless because the order rolled back. Explain why this does not test the actual post-commit gap, then relocate the fault and rewrite the assertions.

**BE-12.3: Contention experiment.** Design two isolated reservation workloads, one with permanent scarcity and one with enough inventory but concurrent writers. Specify which error categories and counters you need to distinguish useful stock conflicts from retry-classification failures.
