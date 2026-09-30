# Reservation state and the retry boundary

## Begin with the actual operation

Read [reservation.service.ts](../../apps/api/src/services/reservation.service.ts), [order-number.ts](../../apps/api/src/services/order-number.ts), and [errors.ts](../../apps/api/src/utils/errors.ts). The central operation is not simply an inventory decrement. A reservation checks whether the user already has a live pending checkout, examines every requested ticket tier, reserves capacity, computes prices, and creates an order with an expiry. Some decisions happen before the transaction, and others happen inside it. That placement determines which facts remain valid when concurrent requests arrive.

You should already understand an asynchronous function, a database transaction, and the distinction between reading a value and conditionally changing it. You do not need to know PostgreSQL internals to complete the first trace. Treat a transaction as a proposed collection of database changes that either commits or fails. Later experiments must establish exactly which failure the database reports and whether the application knows how to retry it.

Write the operation as a sequence of observations and claims. The initial `findFirst` observes an existing pending order for this user and event whose expiry is in the future. Finding one produces an application conflict. Finding none does not reserve the right to be the only checkout. Two requests can both observe absence. This is a useful distinction between a convenient early rejection and a uniqueness guarantee. Do not describe the preliminary query as a lock or assume that its result remains true for the lifetime of the request.

The retry loop attempts the transaction at most five times. It catches only instances of the application's `OptimisticLockError` for retry. The final attempt rethrows that error. The apparent fallback after the loop is therefore not evidence that exhausted optimistic conflicts are converted into the advertised friendly 503 response. Trace the control flow before quoting that response as the behavior users will see. A source file can contain a carefully worded error message on a path that normal loop exits never reach.

## State is a vector, not one number

For one tier, record capacity, sold count, reserved count, and version. Available capacity is computed as capacity minus sold minus reserved. Start with capacity twelve, sold four, reserved three, version nine. The displayed availability is five. Request A wants three tickets; request B wants three tickets. If both read that vector, both locally decide that three fits. The important question is what happens when they attempt to change it.

The conditional update includes the tier identifier and the observed version. A successful update increments reserved count by the requested quantity and increments version by one. In a simplified conditional-update trace, A changes the vector to twelve, four, six, ten. B's condition using version nine no longer matches. The service interprets a zero count as an optimistic-lock error. If a retry subsequently reads A's committed result, B sees only two remaining and rejects the three-ticket request as insufficient inventory.

This trace explains the purpose of the predicate. It does not predict every outcome of two real serializable PostgreSQL transactions. A real database may abort a transaction with a serialization failure rather than returning a zero affected-row count to this application. The current catch block does not retry every arbitrary database exception. That is why a model showing one conditional winner is necessary but insufficient evidence for a production concurrency claim.

A model should preserve the dimensions relevant to the claim. Reducing state to `remaining = remaining - quantity` hides the version comparison and the distinction between reserved and sold inventory. Conversely, modeling every ticket-rendering property is unnecessary when examining the reservation claim. Choose a small state vector that exposes the particular invariant you intend to test.

## Multi-item reservations change the argument

The implementation iterates through requested items within one transaction. Imagine tier A has two seats remaining and tier B has none. A request asks for one of each. The first update may succeed before the second validation rejects the request. Transaction rollback is what prevents a partial reservation from surviving. A test double that immediately mutates a shared JavaScript object and never restores it cannot demonstrate this property, even when it invokes a callback named `$transaction`.

Distinguish a service interaction test from a transactional integration test. The interaction test can verify that both items are checked, that the second error propagates, and that the method does not return an order. The integration test must inspect committed database state after the failure and show that tier A's reserved count and version are unchanged. Verifying the returned error alone misses the inventory leak that matters most to the business.

Now consider repeated tier identifiers in the same request. The service checks each item against the tier's maximum per order independently. It does not first aggregate quantities by tier in this method. That observation is not a complete endpoint vulnerability assessment because request parsing or validation elsewhere may impose additional constraints. It is a precise service-level reason to inspect the caller. The correct lesson is to find the layer that enforces aggregate ownership of a quantity rule, rather than to assume that every rule is enforced by this loop.

The same discipline applies to fractional quantities. This function checks lower and upper bounds but does not explicitly require an integer. A route schema or database type can affect what happens later. A proposed exercise that moves validation into a pure request-normalization function must label that function as a design change. It should not claim that the existing service already rejects every malformed JavaScript number before any database access.

## Order identity creates another contention point

The order-number helper counts existing orders, reads the local calendar year, adds one, and formats a number. This is a human-readable numbering strategy, not a sequence allocator with its own concurrency proof. Two concurrent transactions can calculate the same candidate number. The ultimate outcome depends on database isolation, schema constraints, and error handling. The existing retry loop's narrow exception classification matters here too: an unrelated uniqueness or serialization error is not automatically an `OptimisticLockError`.

For a design exercise, propose replacing counting with an allocation mechanism whose uniqueness property is explicit. A database sequence is one possibility. A separate human display number with a generated internal identifier is another. Explain whether gaps are allowed, whether the year is part of uniqueness, and which clock establishes the year. These choices are not cosmetic. A gap-free accounting requirement imposes different coordination costs from a support-friendly reference number that only needs uniqueness.

Do not repair this exercise by retrying every error indefinitely. Invalid data, missing tables, revoked permissions, and provider outages do not become valid through repetition. A bounded retry policy needs a recognized transient category, an attempt limit, and a way to report failure. If the underlying database driver supplies an error code, a later implementation task should show how that code is translated at a deliberate boundary. The current source's custom error class is not evidence that such translation already exists.

## A paper failure laboratory

Use a sheet with columns for request, observed version, observed available count, attempted quantity, conditional outcome, transaction outcome, and public result. First complete the simplified two-buyer trace. Then change only the transaction outcome: instead of a zero update count, B receives an unclassified serialization exception. Follow the source's catch block. The observation changes from a retry followed by a stock conflict to propagation of the unrecognized error. You have reproduced a control-flow distinction without making a claim about how often PostgreSQL selects either path.

Next make the second item unavailable after the first item has tentatively changed. Keep separate columns for tentative and committed state. Crossing out tentative state on rollback is the point of the exercise. Finally add a failure while generating the order number. This should also prevent the reservation from committing if the transaction is real. A model that commits inventory before allocating the order reference has changed the operation and must not be presented as a faithful extraction.

The laboratory is intentionally safe and deterministic. It sends no requests, touches no database, and needs no package installation. Its output is a reviewable trace and a list of experiments that would require a disposable PostgreSQL instance. That separation lets you learn the control flow now while keeping empirical database claims for an appropriately isolated environment.

## Independent exercises

**BE-01.1: Retry classification.** Construct three error cases: the custom optimistic-lock error on the first attempt, that same error on the fifth attempt, and an unrelated database error on the first attempt. Predict transaction call counts and whether the fallback 503 is reached. Explain why a broad catch-and-retry replacement would change the failure contract.

**BE-01.2: Aggregate demand.** A tier allows at most four tickets per order. A request contains two entries for that same tier, each requesting three tickets. Identify exactly what this method checks, what additional source evidence you need before judging endpoint behavior, and where you would place a proposed normalization rule. Include a rollback-oriented test case for a different second tier that has insufficient stock.

**BE-01.3: Evidence design.** Design one interaction test and one database integration test for partial multi-tier failure. Give each test a distinct assertion that the other cannot justify. Finish with a two-sentence explanation suitable for a pull request reviewer who asks whether the tests prove that overselling is impossible.

Read the separate review after committing your trace and predictions to a document. An answer that names serializable isolation but never identifies the application's actual retry condition has missed the central boundary.
