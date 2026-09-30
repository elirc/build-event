# Completion, admission, and irreversible effects

## Compare two conditional transitions

Read [order.service.ts](../../apps/api/src/services/order.service.ts) and [checkin.service.ts](../../apps/api/src/services/checkin.service.ts). Both contain a conditional state transition, but the surrounding effects differ. Order completion changes an order, inventory, and ticket rows inside a database transaction, then generates QR artifacts after the transaction. Check-in claims a single valid ticket and records staff and time. Comparing them teaches why the same phrase, "only one winner," does not describe the whole user experience.

Start by naming the entity whose transition is being claimed. Completion claims a pending order. Check-in claims a valid ticket. The order's identifier and the ticket's identifier are not interchangeable idempotency keys. One order can issue several tickets. One ticket can be presented at several doors. A design that deduplicates scans by order would incorrectly reject legitimate admission for another ticket in that order.

Also name the external consequence. Generating an artifact is a technical side effect whose success can be recorded and retried. Admitting a person through a door is a physical action that software may only request or observe. The database can serialize claims to a ticket while a staff member admits someone after seeing an old screen, ignores an error, or works offline. The service's claim is a necessary component of online admission control, not proof that a human action is perfectly synchronized with a row update.

## Completion rereads before claiming

`completeOrder` receives an order object but rereads the full order inside the transaction, including user and items. If the current row is missing or not pending, it returns false. It then conditionally updates the pending row to completed, captures a completion time, and clears expiry. A zero affected-row count also returns false. Only a successful claim proceeds to inventory changes and ticket creation.

For each order item, sold count increases by quantity, reserved count decreases by quantity, and tier version increases. The method creates one valid ticket for each unit. Ticket names and email come from the user included in that transactional read. These facts identify the transactional success boundary: the order is completed, inventory has moved from reserved to sold, and ticket records exist together if the transaction commits as intended.

A failed ticket creation should roll back the preceding order and inventory changes in a real transaction. A fake callback wrapper does not prove that behavior. Design an integration test that fails after the first ticket insertion in a multi-ticket order, then checks the order's status, both inventory counters, and ticket count from a fresh database read. Those assertions matter together. Checking only the absence of a success response can miss a partially completed sale.

Conditional completion also makes duplicate invocations more subtle than duplicate database effects. A second invocation that sees completed state returns false. Free checkout handles that false result by reloading the order and accepting a completed row owned by the same user. That reconciliation is caller behavior; `completeOrder` itself does not return the same rich success value on every repetition. Distinguish an idempotent state effect from identical responses across all entry points.

## The artifact gap

After a successful transaction, the method reads tickets for the order and generates their QR artifacts concurrently with `Promise.all`. If generation rejects, the database transaction has already committed. The caller can receive a failure even though the order is completed and its tickets exist. Repeating completion is not a general artifact repair mechanism because the repeated call can return false before reaching generation.

Trace an order for two tickets. The transaction commits both ticket rows. QR generation succeeds for ticket A and fails for ticket B. The aggregate promise rejects, but a rejected aggregate does not undo A's completed work or the committed database rows. Nor does it imply that every other asynchronous operation was cancelled. This is why the incident's repair question is about identifying and finishing missing artifacts, rather than resetting the order to pending and issuing tickets again.

A proposed recovery design could record artifact readiness per ticket and use a retry worker with a stable artifact identity. Another proposal could render on demand from persisted ticket data. Either requires decisions about authorization, storage, corruption, retry limits, and observability. This chapter does not install either design. A good capstone will write its desired invariant explicitly: every valid issued ticket eventually has a retrievable artifact, without creating additional ticket entitlements during repair.

Avoid a common counterproposal: put every slow external artifact operation inside the sale transaction and assume the problem disappears. Holding a database transaction open across remote work can increase contention and still cannot atomically commit arbitrary external storage with PostgreSQL. An external write can succeed before a later database rollback. Moving the call changes the failure window; it does not create a cross-system atomic commit protocol by itself.

## Check-in validates several identities

The check-in service first verifies the QR token through its verifier dependency. An invalid payload is rejected. The payload's event identifier must match the requested event before the database lookup. After loading the ticket, the service compares its stored ticket code with the payload code and its stored event with the requested event. These checks connect a presented credential to the persisted entitlement rather than trusting one identifier in isolation.

A unit test with a mocked verifier can show that these comparisons happen. It cannot show that the signature algorithm is secure, that real tokens are parsed correctly, or that signing keys are distributed safely. Similarly, passing a staff identifier into this service does not prove that an HTTP caller is authorized to act as that staff member. Authorization must be traced through the route and middleware. Keep cryptographic authenticity, event scoping, staff authorization, and state eligibility as four separate review questions.

Already checked-in tickets return recorded check-in information. Other non-valid statuses return a failure. For a valid ticket, the mutation condition includes ticket identifier, event identifier, and valid status. It records the new status, a captured time, and staff identifier. The conditional mutation prevents a stale valid read from automatically authorizing a second successful state transition.

## Worked trace: the losing door

Door A and door B both read the ticket as valid. A's conditional update succeeds and records staff A and time A. B's condition then affects zero rows. B reloads the current ticket. If it sees checked-in state, it returns the recorded time and staff name, rather than inventing a second successful scan using B's locally captured time. This response gives the operator a reason for refusal and identifies the actual winning record.

The reread also handles other outcomes. If the ticket no longer exists, the response reports not found. If it exists in another status, the response reflects that status. A zero count does not logically imply that another scanner checked it in; a different state change can invalidate the predicate. This is why tests should cover more than the duplicate-winner branch. The source's explicit reread is a form of reconciliation after losing permission to change state.

The success response includes attendee name, tier name, and optional seat label from the originally loaded ticket. The service does not reload all descriptive metadata after a successful claim. That does not necessarily create a bug, but it defines the freshness of the returned display data. A review should distinguish the authoritative mutation predicate from descriptive fields used to help staff recognize the attendee.

## Failure laboratory and independent exercises

For the paper laboratory, draw three lanes: database transaction, artifact generation, and HTTP caller. Place the completion commit before both artifact outcomes. Make one artifact fail and show which facts are durable before the caller sees the error. Then draw two scanner lanes and one ticket row. Circle the conditional mutation as the point where one online claimant wins. Do not draw the physical gate opening as part of the database transaction.

**BE-03.1: Repair without reissuing.** An order is completed, three valid tickets exist, and only two artifacts are available. Write an operator recovery plan that avoids resetting completion or inserting duplicate tickets. Identify which existing source path fails to provide a complete retry solution and what additional readiness evidence a proposed repair worker needs.

**BE-03.2: Loser responses.** Build three losing-scan schedules ending in checked-in, revoked or otherwise non-valid, and missing state. Predict the source's response category and identify which stored timestamp or staff record, if any, is returned. Explain why the loser's attempted time must not overwrite the winner's time.

**BE-03.3: Proof boundaries.** A test stubs QR verification, wraps the completion callback without real rollback, and executes two scans sequentially. List three useful things that test can verify and three important things it cannot prove. Propose one additional experiment for each missing claim, keeping external systems and physical admission outside the unit test's authority.

The review rewards precise boundaries over broad slogans. A database state transition can be correct while artifact delivery is incomplete. A scanner response can be correct while an operational admission policy still needs design. Learning to report both facts is part of engineering the system responsibly.
